# EMi companion

EMi is an isolated Shadow DOM widget on the company homepage and its three service pages. Existing layouts, animations, inquiry dialog, Render mail backend, SEO, and founder profile remain intact.

## Runtime

- Deferred loader → isolated widget → Canvas 2D compositing of approved, pre-rendered 3D character assets. Appearance is identical on browsers with and without WebGL. This is a reference-based rendered character, not an interactive polygon mesh.
- `emi-reference-v2.webp` is the supplied character extracted onto transparency. `emi-poses-v2.webp` is a 4×3 identity-preserving action atlas. Both were produced using the built-in image generator from the user's reference and encoded as WebP with alpha. Neither the previous procedural mesh nor the old flat robot is loaded.
- Click/Enter opens text chat. Drag picks it up with reaching hands and swinging lower limbs; release estimates recent gesture velocity and applies substepped gravity, one small bounce, landing, and dust-off. There is no scroll-induced body tilt or spin.
- Idle sequence: entrance peek/wave → yawn at16s → sit at19s → yawn at25.5s → sleep at28.5s. Interaction wakes it with an uninterrupted2.6s stretch. Head articulation continuously follows nearby pointers without switching left/right images. Subtle breathing keeps the same approved artwork alive.
- Display-synchronized animation avoids timer-induced skipped frames. Action changes blend over 280ms, including interrupted gestures, using alpha-preserving compositing. Desktop display size is 148×166px and mobile is 120×136px (about 20% smaller); the chat remains independently sized. Drag targets ease into place while recent pointer samples retain the throw direction.
- Pause and minimize controls are saved locally. `prefers-reduced-motion` disables idle animation and throwing; background tabs, minimized widgets, and existing open dialogs stop rendering.
- Chat history stays in memory and resets on a new page load or Clear. Only display preferences are saved in localStorage. Messages sent for an AI response may be processed by Vercel AI Gateway and its selected provider under their policies. Do not enter secrets or sensitive personal information. There is no application-side conversation database or message logging.

## API and deployment

The public domain belongs to the `ethanportfolio` Vercel gateway. That repository's `src/server.ts` handles `/api/emi-chat`, using an identical copy of `backend/emi-assistant.mjs` plus a TypeScript declaration. Keep these copies in sync. The existing `/assets/*` proxy serves the companion from the company origin.

The handler uses Vercel AI Gateway's OpenAI-compatible HTTP endpoint with approved company context. Model: `google/gemini-3.8-flash`, overrideable via `EMI_MODEL`. Authorization is read per request from `AI_GATEWAY_API_KEY`, the injected OIDC header, or `VERCEL_OIDC_TOKEN`; nothing is exposed to the client. Runtime OIDC availability does not guarantee team credits or provider verification. If unavailable, the response is explicitly labeled **Studio guide**, with `mode: guide`; model replies use `mode: ai`. `EMI_AI_ENABLED=false` forces guide mode.

No credentials, payment settings, or new paid services are created by this change. No inquiries or emails are sent by chat; approved contact links open the existing inquiry form. Test provider availability after deployment with one ordinary company question and inspect only the returned mode/notice, never credentials.

Requests require a canonical Origin, valid JSON, 1–6 user/assistant messages, and at most 700 characters/message and 12KB/body. Provider timeout:18s; output cap:450 tokens. Best-effort in-memory limits:12 messages/IP per5min, 250 model requests/hour/instance. These reset at restart and are not shared across serverless instances. They are not a hard billing cap; use provider/platform spend controls before high-volume promotion.

## Validation

`npm run check && npm test && npm run build` covers existing inquiry behavior, backend input/origin/rate checks, mocked AI and failure modes, physics at320–1920px, throw direction/bounce at slow and fast frame rates, and yawn/sleep/wake/recovery sequences. Gateway: clean generated output, then `VERCEL=1 npm run build && npx tsc --noEmit`.

Browser QA should cover click vs drag, bounded landing, sleeping/waking, pause/minimize/restore, Arabic/English, keyboard Escape, the contact link opening the existing dialog, responsive chat and reference appearance. The reference renderer requires only Canvas2D; no GPU/WebGL fallback changes the character identity.

## Reference asset prompts

Cutout (background-extraction): extract the exact supplied robot onto transparent background; preserve pose, proportions, broad glossy face, curved cyan eyes, titanium trim, navy armor, EM/infinity chest, hand-on-hip stance and silver-soled boots. Remove only background/floor, no antenna or redesign.

Atlas (identity-preserve): regular4×3 transparent sprite sheet, same character/materials/camera/scale. Ordered poses: relaxed, wave, look left, look right; held/reaching/dangling, falling/arms out, crouched landing, dust shoulder; open-mouth yawn, both-arms-overhead stretch, seated sleep, seated awake. No labels/grid, padding and consistent baseline.
