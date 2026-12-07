"""KIRA HUD API: one central state document, updatable via REST and WebSocket.

Every mutation saves the whole state and broadcasts it to all WebSocket clients.
"""
import json
import logging
from typing import Any, Literal

from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import ValidationError

from lib.db import db
from lib.sample_state import build_sample_state
from models.kira import (
    ActionIn, CommandIn, ContextIn, CoreIn, Draft, DraftEditIn, FeedItem, KiraState, NoteIn,
    NotifyIn, SystemAction, now_iso,
)

router = APIRouter()
logger = logging.getLogger(__name__)
STATE_ID = "main"
MAX_ACTIONS = 30
MAX_FEED = 40

CONTEXT_LABELS = {"normal": "Normal", "game": "Oyun", "work": "Çalışma", "night": "Gece"}


class Hub:
    def __init__(self) -> None:
        self.clients: set[WebSocket] = set()

    async def broadcast(self, state: KiraState) -> None:
        msg = json.dumps({"type": "state", "state": state.model_dump()})
        for ws in list(self.clients):
            try:
                await ws.send_text(msg)
            except Exception:
                self.clients.discard(ws)


hub = Hub()


async def load_state() -> KiraState:
    doc = await db.kira_state.find_one({"id": STATE_ID}, {"_id": 0, "id": 0})
    if not doc:
        state = build_sample_state()
        await db.kira_state.update_one({"id": STATE_ID}, {"$set": state.model_dump()}, upsert=True)
        return state
    try:
        return KiraState(**doc)
    except ValidationError:
        logger.warning("stored state invalid; resetting to sample")
        state = build_sample_state()
        await db.kira_state.replace_one({"id": STATE_ID}, {"id": STATE_ID, **state.model_dump()}, upsert=True)
        return state


async def save_state(state: KiraState) -> KiraState:
    state.actions = state.actions[:MAX_ACTIONS]
    state.feed = state.feed[:MAX_FEED]
    state.updated_at = now_iso()
    await db.kira_state.replace_one({"id": STATE_ID}, {"id": STATE_ID, **state.model_dump()}, upsert=True)
    await hub.broadcast(state)
    return state


def log_action(state: KiraState, **kw: Any) -> None:
    state.actions.insert(0, SystemAction(**kw))


async def apply_patch(patch: dict[str, Any]) -> KiraState:
    """Shallow-merge top-level keys (objects merge one level deep), then validate."""
    state = await load_state()
    data = state.model_dump()
    for key, value in patch.items():
        if key not in KiraState.model_fields or key == "updated_at":
            continue
        if isinstance(value, dict) and isinstance(data.get(key), dict):
            data[key] = {**data[key], **value}
        else:
            data[key] = value
    try:
        new_state = KiraState(**data)
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=json.loads(exc.json()))
    return await save_state(new_state)


@router.get("/state", response_model=KiraState)
async def get_state():
    return await load_state()


@router.patch("/state", response_model=KiraState)
async def patch_state(patch: dict[str, Any]):
    return await apply_patch(patch)


@router.post("/state/reset", response_model=KiraState)
async def reset_state():
    return await save_state(build_sample_state())


@router.put("/state/core", response_model=KiraState)
async def set_core(body: CoreIn):
    state = await load_state()
    state.core = body.core
    return await save_state(state)


@router.put("/state/context", response_model=KiraState)
async def set_context(body: ContextIn):
    state = await load_state()
    if state.context_mode != body.context_mode:
        state.context_mode = body.context_mode
        if body.context_mode == "game":
            state.core = "focus"
        elif state.core == "focus":
            state.core = "idle"
        log_action(state, title=f"{CONTEXT_LABELS[body.context_mode]} bağlamı etkin", detail="Bağlam modu değiştirildi", status="info", source="context")
    return await save_state(state)


@router.post("/actions", response_model=KiraState)
async def add_action(body: ActionIn):
    state = await load_state()
    log_action(state, **body.model_dump())
    return await save_state(state)


@router.post("/commands", response_model=KiraState)
async def add_command(body: CommandIn):
    state = await load_state()
    state.feed.insert(0, FeedItem(kind="command", text=body.text.strip(), source=body.source))
    log_action(state, title="Komut alındı", detail=body.text.strip()[:80], status="info", source="command")
    return await save_state(state)


@router.post("/notes", response_model=KiraState)
async def add_note(body: NoteIn):
    state = await load_state()
    state.feed.insert(0, FeedItem(kind="note", text=body.text.strip()))
    return await save_state(state)


@router.delete("/feed/{item_id}", response_model=KiraState)
async def delete_feed_item(item_id: str):
    state = await load_state()
    before = len(state.feed)
    state.feed = [f for f in state.feed if f.id != item_id]
    if len(state.feed) == before:
        raise HTTPException(status_code=404, detail="Kayıt bulunamadı")
    return await save_state(state)


@router.post("/notify", response_model=KiraState)
async def notify_phone(body: NotifyIn):
    """MOCKED push: records the notification; a real bridge can listen on /api/ws."""
    state = await load_state()
    if not state.indicators.mobile_bridge:
        raise HTTPException(status_code=409, detail="Mobil köprü bağlı değil")
    state.feed.insert(0, FeedItem(kind="notification", title=body.title.strip(), text=body.body.strip()))
    log_action(state, title="Telefona bildirim iletildi", detail=body.title.strip(), status="success", source="phone")
    return await save_state(state)


@router.post("/mails/{mail_id}/read", response_model=KiraState)
async def mark_mail_read(mail_id: str):
    state = await load_state()
    mail = next((m for m in state.mails if m.id == mail_id), None)
    if not mail:
        raise HTTPException(status_code=404, detail="Mail bulunamadı")
    mail.read = True
    return await save_state(state)


@router.post("/mails/{mail_id}/draft", response_model=KiraState)
async def draft_from_mail(mail_id: str):
    state = await load_state()
    mail = next((m for m in state.mails if m.id == mail_id), None)
    if not mail:
        raise HTTPException(status_code=404, detail="Mail bulunamadı")
    name = mail.sender.split("·")[0].strip()
    state.draft = Draft(
        platform="email",
        recipient=mail.sender,
        body=f"Merhaba {name},\n\n“{mail.subject}” konusundaki mesajın için teşekkürler. İnceleyip en kısa sürede dönüş yapacağım.\n\nİyi çalışmalar.",
    )
    mail.read = True
    log_action(state, title="Mail için taslak hazırlandı", detail=mail.subject, status="info", source="message")
    return await save_state(state)


@router.put("/draft", response_model=KiraState)
async def edit_draft(body: DraftEditIn):
    state = await load_state()
    if not state.draft or state.draft.status != "pending":
        raise HTTPException(status_code=404, detail="Bekleyen taslak yok")
    state.draft.body = body.body.strip()
    if body.recipient:
        state.draft.recipient = body.recipient.strip()
    return await save_state(state)


PLATFORM_LABELS = {"whatsapp": "WhatsApp", "instagram": "Instagram", "email": "E-posta"}


@router.post("/draft/{decision}", response_model=KiraState)
async def decide_draft(decision: Literal["approve", "cancel"]):
    """MOCKED send: approving logs the send; no message leaves the app."""
    state = await load_state()
    if not state.draft or state.draft.status != "pending":
        raise HTTPException(status_code=404, detail="Bekleyen taslak yok")
    label = PLATFORM_LABELS[state.draft.platform]
    if decision == "approve":
        state.draft.status = "sent"
        log_action(state, title=f"{label} mesajı gönderildi", detail=f"Alıcı: {state.draft.recipient}", status="success", source="message")
    else:
        state.draft.status = "cancelled"
        log_action(state, title=f"{label} taslağı iptal edildi", detail=f"Alıcı: {state.draft.recipient}", status="warning", source="message")
    return await save_state(state)


@router.websocket("/ws")
async def ws_endpoint(ws: WebSocket):
    """Live channel. Server → client: {type:'state', state}. Client → server: {type:'patch', patch:{...}}."""
    await ws.accept()
    hub.clients.add(ws)
    try:
        await ws.send_text(json.dumps({"type": "state", "state": (await load_state()).model_dump()}))
        while True:
            raw = await ws.receive_text()
            try:
                msg = json.loads(raw)
                if msg.get("type") == "patch" and isinstance(msg.get("patch"), dict):
                    await apply_patch(msg["patch"])
            except (json.JSONDecodeError, HTTPException) as exc:
                await ws.send_text(json.dumps({"type": "error", "detail": str(getattr(exc, "detail", exc))}))
    except WebSocketDisconnect:
        pass
    finally:
        hub.clients.discard(ws)
