# EM Studios

The EM Studios company website presents the studio as a point of contact between businesses and technology teams across Asia, Europe, and North America.

## Run and build

Node.js 20 or newer. No dependencies or installation step.

    npm run dev
    npm run check
    npm run build

The production build is the self-contained static directory dist/. Existing hosting and domain settings are retained. The GitHub Pages workflow still validates pushes; its deployment remains manually triggered.

## Experience

- Pale grey canvas, near-black type, pill buttons and cards with cut-out corners, in a light and a dark theme. Geist (Latin) and IBM Plex Sans Arabic are self-hosted in `assets/fonts/`.
- The H1 carries the primary keyword: "Web development and management" / "برمجة المواقع وإدارتها".
- The hero shows the studio name over the LineSpiral WebGL background (`assets/line-spiral.js`, adapted from React Bits; its licence notice is in the file). The closing section uses it too. The founder photo appears only in the Studio section. A draggable deck shows the published websites.
- Published websites open in a new tab. Every project also has a details dialog with a shareable URL (`/#project-forma`); the browser Back button closes it.
- Horizontal design gallery with category filters, service cards, a four-step process that sharpens with the scroll, founder section, ways to work, questions, and one inquiry dialog available from every page.
- Everything is readable without JavaScript, and all effects respect `prefers-reduced-motion`.

## Content

The collaboration grid describes types of partners and target regions. It does not imply confirmed commercial relationships, registered offices, or endorsements from the reference agencies. Replace these profiles with verified partner information when available.

Atlas, Forma, the Planora mobile direction, Meridian, Aurea, and Serein are original concept explorations, not claims of commissioned client work or shipped applications. The four retained gallery items are independent visual/reference studies and are identified as such in their details.

The original contact address and WhatsApp, Telegram, and GitHub links are retained. The inquiry form submits validated project inquiries to the Render-hosted Node.js API, which applies origin checks, input validation, rate limiting, and idempotency before sending through Resend. The API does not expose inquiry contents publicly. Delivery depends on the configured Render service and Resend credentials.

## Artwork

Project assets are local and have no third-party hotlinks:

| Asset | Art direction |
| --- | --- |
| assets/ehab-alhayek-founder.webp | The founder’s original supplied portrait. |
| assets/ehab-alhayek-founder-studio.webp | Edited studio portrait using the supplied founder photo for facial identity and a separate outfit/pose reference, optimized as WebP. |
| assets/em-bridge.webp | A continuous brushed-titanium bridge sculpture with cobalt and cyan rim light in a midnight studio. |
| assets/atlas-platform.webp | A restrained financial-platform design on a dark laptop with floating dashboard panels. |
| assets/forma-commerce.webp | Editorial ivory-and-cobalt commerce on a silver monitor and tablet in a sandstone studio. |
| assets/planora-mobile.webp | Three titanium phones with an ivory-and-blue productivity and calendar concept. |
| assets/meridian-platform.webp | An international logistics platform on a silver laptop and tablet in a pale-blue architectural studio. |
| assets/aurea-studio.webp | An ivory-and-sage architecture website with spacious editorial layouts and Mediterranean photography. |
| assets/serein-hospitality.webp | A coastal hospitality and booking concept across a silver desktop display and phone. |

The corresponding motion MP4 assets are six-second H.264 loops made from these original stills with continuous camera movement. They are animated artwork previews, not recordings of functioning applications. The three new contact-gallery WebP images total about 533 KB; each video is about 400–450 KB. Prior artwork remains in the repository for continuity.

## Editing

`index.html` and `services/*/index.html` contain structure and copy. Arabic text sits beside the English in the same element: `data-ar` for text, `data-ar-label` for `aria-label`, `data-ar-alt` for `alt`, `data-ar-content` for meta content. Project details live in the `projects` object in `app.js` as `[English, Arabic]` pairs. `studio.js` switches the language. Raise the `?v=` number on `styles.css`, `app.js` and `studio.js` in all pages after changing them.

## Interactive project brief builder

`/tools/project-brief/` is a free, bilingual (English/Arabic) browser-based project brief builder. Visitors can describe a project, choose capabilities, set timing and an optional budget range, then generate a structured brief to copy, download as text, or share by email. The tool performs generation entirely in the visitor's browser; it does not transmit or persist form answers. Its `WebApplication` structured data and sitemap entry describe the actual utility, not a mockup or a claim of paid product traction. The gateway does not route `/tools/` yet, so the tool returns 404 on emstudios.tech and the homepage does not link to it. The production build copies `tools/` into `dist/tools/`.

## Studio services, languages, and live portfolio

The homepage leads with direct development, design, and automation services. The three service pages under `/services/` describe deliverables and process. Live portfolio screenshots link to the three supplied public projects; no payment backend, commercial metrics, or client endorsement is implied. Concept work remains separate. Client feedback is held until genuine quotes and publication consent are supplied.

`studio.js` applies the Arabic copy stored in the markup. Manual language selection persists locally and overrides IP-based defaults. `/api/studio-locale` uses Vercel country headers without retaining the visitor’s IP; browser language is the fallback. On the main domain this endpoint is served by the portfolio gateway server, before the personal app. The gateway also forwards `/services/*`, `/studio.js`, and `/translations.json` to the company deployment.

## Inquiry API on Render

`backend/inquiry-server.mjs` runs independently with Node 20+ and no dependencies. It accepts JSON at `POST /inquiries`, limits payload and field sizes, checks allowed browser origins, rate-limits by client IP, and keeps successful request IDs for safe retries within one running instance. Provider idempotency protects retries across restarts. The limits are in-memory and reset on process restart; use shared storage before scaling horizontally.

The recipient is fixed to `contact@emstudios.tech`. Set `RESEND_API_KEY` in the Render service dashboard and verify the `emstudios.tech` sending domain with Resend. `MAIL_FROM` defaults to `EM Studios <contact@emstudios.tech>`. No secrets belong in Git or the browser. `/health` reports service health and whether a mail credential is configured. A provider acceptance is required before the form reports success; this does not guarantee mailbox delivery. Without the credential the API returns 503 and the form keeps the visitor’s text with an explicit delivery-not-configured notice. The domain’s receiving mailbox/MX must also exist.

Run `npm test` for API validation, fixed-recipient, provider-failure, and retry checks. Render Free can sleep on idle; the form allows up to 90 seconds and never reports an unconfirmed send as success.


## Inquiry confirmation

Successful provider acceptance closes the inquiry dialog and opens a dismissible, branded notification at the top of the page. It announces the success in the current language. Failed requests retain their form content and show an error; they never trigger the success notification.

Placeholder testimonials were removed. Add a testimonials section only with genuine, approved client feedback.


## Search visibility

Public pages are crawlable. `robots.txt` explicitly permits Google, Bing, and the search/fetch agents for ChatGPT, Claude, and Perplexity, while excluding `/api/`. The sitemap lists the company, three service pages, and Ehab's canonical profile. The gateway repository (`ethanportfolio`) serves its own discovery files directly, including a server fallback, so discovery no longer depends on an upstream deployment. Keep the discovery files in both repositories aligned when adding public pages.

The profile's server-rendered metadata and Person/ProfilePage data describe Ehab as an AI and web developer, AI Engineering student, and founder of EM Studios in Gaza, Palestine. The company uses the same Person ID and role. No training audience numbers or additional credentials are inferred.

### Cloudflare access

Repository rules do not override Cloudflare's edge policies or managed robots response. In Cloudflare, review **Security → Settings → AI Crawler and Agent access policies** and allow Search traffic and the intended personal agents. Keep API protections in place. Use Security Events to inspect blocks before changing rules. Error `1010` refers to browser-signature blocking / Browser Integrity Check; a failed library-default request alone does not prove verified search crawlers are blocked. Verify the custom domain with Search Console's live URL inspection and inspect the final public robots response after policy changes. GPTBot's model-training policy is separate from OAI-SearchBot's search access.
