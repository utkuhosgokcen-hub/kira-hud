"""KIRA central state — one JSON document feeds every HUD module.

Mirror: frontend/src/lib/kira-types.ts (keep both in sync in the same edit).
"""
import uuid
from datetime import datetime, timezone
from typing import Literal, Optional

from pydantic import BaseModel, Field

CoreState = Literal["idle", "listening", "speaking", "focus"]
ContextMode = Literal["normal", "game", "work", "night"]


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def new_id() -> str:
    return str(uuid.uuid4())


class Indicators(BaseModel):
    pc_connected: bool = True
    mobile_bridge: bool = True
    voice_lock: bool = False
    security_lock: bool = True


class Weather(BaseModel):
    city: str
    temp_c: float
    feels_like_c: float
    high_c: float
    low_c: float
    condition: str
    condition_key: Literal["sunny", "partly", "cloudy", "rain", "storm", "snow", "night"]
    precipitation_pct: int
    wind_kmh: int
    humidity_pct: int
    advice: str


class Mail(BaseModel):
    id: str = Field(default_factory=new_id)
    sender: str
    subject: str
    summary: str
    priority: Literal["high", "normal"] = "normal"
    time: str = Field(default_factory=now_iso)
    read: bool = False


class NewsItem(BaseModel):
    id: str = Field(default_factory=new_id)
    title: str
    summary: str
    tag: str


class News(BaseModel):
    city_name: str
    general: list[NewsItem]
    city: list[NewsItem]


class SystemAction(BaseModel):
    id: str = Field(default_factory=new_id)
    title: str
    detail: str = ""
    status: Literal["success", "warning", "info"] = "info"
    source: Literal["pc", "context", "phone", "command", "message"] = "pc"
    time: str = Field(default_factory=now_iso)


class Draft(BaseModel):
    id: str = Field(default_factory=new_id)
    platform: Literal["whatsapp", "instagram", "email"]
    recipient: str
    body: str
    status: Literal["pending", "sent", "cancelled"] = "pending"
    created_at: str = Field(default_factory=now_iso)


class FeedItem(BaseModel):
    id: str = Field(default_factory=new_id)
    kind: Literal["note", "command", "notification"]
    text: str
    title: Optional[str] = None
    source: Literal["text", "voice", "external"] = "text"
    created_at: str = Field(default_factory=now_iso)


class Phone(BaseModel):
    device_name: str
    battery_pct: int
    ping_ms: int


class KiraState(BaseModel):
    core: CoreState = "idle"
    context_mode: ContextMode = "normal"
    indicators: Indicators = Field(default_factory=Indicators)
    weather: Weather
    mails: list[Mail]
    news: News
    actions: list[SystemAction]
    draft: Optional[Draft] = None
    feed: list[FeedItem]
    phone: Phone
    updated_at: str = Field(default_factory=now_iso)


# ---- request bodies ----
class CommandIn(BaseModel):
    text: str = Field(min_length=1, max_length=500)
    source: Literal["text", "voice", "external"] = "text"


class NoteIn(BaseModel):
    text: str = Field(min_length=1, max_length=500)


class NotifyIn(BaseModel):
    title: str = Field(min_length=1, max_length=80)
    body: str = Field(default="", max_length=300)


class CoreIn(BaseModel):
    core: CoreState


class ContextIn(BaseModel):
    context_mode: ContextMode


class DraftEditIn(BaseModel):
    body: str = Field(min_length=1, max_length=1000)
    recipient: Optional[str] = None


class ActionIn(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    detail: str = ""
    status: Literal["success", "warning", "info"] = "info"
    source: Literal["pc", "context", "phone", "command", "message"] = "pc"
