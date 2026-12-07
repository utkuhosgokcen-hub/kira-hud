# KIRA — Web HUD + Mobile Control (SPEC)

Single-page Turkish HUD for a personal AI assistant. No login (anyone with the link). All data is editable SAMPLE data in ONE central state document.

## Data model (Mongo `kira_state`, single doc `id="main"`; Pydantic `backend/models/kira.py` ↔ TS `frontend/src/lib/kira-types.ts`)
KiraState: core (idle|listening|speaking|focus), context_mode (normal|game|work|night), indicators {pc_connected, mobile_bridge, voice_lock, security_lock}, weather, mails[], news {city_name, general[], city[]}, actions[] (timeline, max 30), draft (whatsapp|instagram|email, status pending|sent|cancelled) | null, feed[] (note|command|notification, max 40), phone {device_name, battery_pct, ping_ms}, updated_at.
Sample seed: `backend/lib/sample_state.py` (auto-created on first GET; `POST /api/state/reset` restores). Seed: 3 mails, 4 general + 3 İstanbul news, 4 actions, 1 pending WhatsApp draft to "Annem", 2 feed items, security_lock=true.

## API (all under /api, every mutation returns full KiraState and broadcasts over WS)
GET /state · PATCH /state (top-level merge; object keys merge 1 level) · POST /state/reset · PUT /state/core {core} · PUT /state/context {context_mode} (game→core focus; logs action) · POST /actions · POST /commands {text, source} (logs only — no AI reply) · POST /notes {text} · DELETE /feed/{id} · POST /notify {title, body} (MOCKED push, 409 if mobile_bridge off) · POST /mails/{id}/read · POST /mails/{id}/draft (creates email draft) · PUT /draft {body} · POST /draft/approve|cancel (MOCKED send; 404 if no pending) · WS /api/ws (server→{type:'state',state}; client→{type:'patch',patch}).

## External updates (frontend)
- window.postMessage({type:'kira:patch', patch}) / 'kira:state' / 'kira:command' {text} / 'kira:core' {core} / 'kira:reset'
- window.KIRA.update(patch) / command(text) / setCore(core) / reset() / getState()
- WebSocket /api/ws pushes state into the react-query cache (key ['kira-state']).

## UX
- Desktop ≥1024px: 3 columns (Weather+Mail | Reactor core + Draft | News+Timeline+Phone), command dock fixed bottom with chips.
- Mobile: compact core, bottom tab bar (Özet/Mesaj/Telefon/Sistem) + big mic button.
- Voice: browser Web Speech API tr-TR (speak → core "speaking"; mic → "listening"). Voice lock disables mic. Security lock requires a second click to approve draft.
- Night context dims UI.
