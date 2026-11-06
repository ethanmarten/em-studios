# EMi companion

EMi is an isolated Shadow DOM widget on the company homepage and its three service pages. Existing layouts, animations, inquiry dialog, Render mail backend, SEO, and founder profile remain intact.

## Runtime

- Deferred loader → widget → local Three.js renderer and original articulated geometry. No external model, textures, fonts or runtime CDN are needed.
- WebGL unavailable/context lost → articulated SVG fallback with the same chat and drag controls.
- Click/Enter opens text chat; drag picks up the robot; release applies bounded gravity, wall collision and damped landing. After inactivity it waves, sits, then sleeps. Pointer proximity/scroll wakes it.
- Pause and minimize controls are saved locally. `prefers-reduced-motion` disables idle animation and throwing; background tabs, minimized widgets, and existing open dialogs stop rendering.
- Chat history stays in memory and resets on a new page load or Clear. Only display preferences are saved in localStorage. Messages sent for an AI response may be processed by Vercel AI Gateway and its selected provider under their policies. Do not enter secrets or sensitive personal information. There is no application-side conversation database or message logging.

## API and deployment

The public domain belongs to the `ethanportfolio` Vercel gateway. That repository's `src/server.ts` handles `/api/emi-chat`, using an identical copy of `backend/emi-assistant.mjs` plus a TypeScript declaration. Keep these copies in sync. The existing `/assets/*` proxy serves the companion from the company origin.

The handler uses Vercel AI Gateway's OpenAI-compatible HTTP endpoint with approved company context. Model: `google/gemini-3.8-flash`, overrideable via `EMI_MODEL`. Authorization is read per request from `AI_GATEWAY_API_KEY`, the injected OIDC header, or `VERCEL_OIDC_TOKEN`; nothing is exposed to the client. Runtime OIDC availability does not guarantee team credits or provider verification. If unavailable, the response is explicitly labeled **Studio guide**, with `mode: guide`; model replies use `mode: ai`. `EMI_AI_ENABLED=false` forces guide mode.

No credentials, payment settings, or new paid services are created by this change. No inquiries or emails are sent by chat; approved contact links open the existing inquiry form. Test provider availability after deployment with one ordinary company question and inspect only the returned mode/notice, never credentials.

Requests require a canonical Origin, valid JSON, 1–6 user/assistant messages, and at most 700 characters/message and 12KB/body. Provider timeout:18s; output cap:450 tokens. Best-effort in-memory limits:12 messages/IP per5min, 250 model requests/hour/instance. These reset at restart and are not shared across serverless instances. They are not a hard billing cap; use provider/platform spend controls before high-volume promotion.

## Validation

`npm run check && npm test && npm run build` covers existing inquiry behavior, backend input/origin/rate checks, mocked AI and failure modes, physics at320–1920px, and model transforms/framing for all nine poses. Gateway: clean generated output, then `VERCEL=1 npm run build && npx tsc --noEmit`.

Browser QA should cover click vs drag, bounded landing, sleeping/waking, pause/minimize/restore, Arabic/English, keyboard Escape, the contact link opening the existing dialog, responsive chat and WebGL fallback. A cloud browser without GPU/WebGL cannot verify the final GPU-rendered materials; report that limitation.
