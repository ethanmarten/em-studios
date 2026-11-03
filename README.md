# EM Studios

A new, independent EM Studios company website inspired by the four supplied design references. The original `ethanmarten/ethanportfolio` repository is unchanged.

## Run locally

Requires Node.js 20 or newer. No dependency installation is needed.

```sh
npm run dev
```

Open `http://localhost:3000`.

```sh
npm run check
npm run build
```

Deploy the generated `dist/` directory to any static host. All asset links are relative, including those inside SVG image viewports, so deployment under a GitHub Pages repository path works.

## GitHub Pages

The workflow in `.github/workflows/pages.yml` validates pushes to `main`. Deployment runs only when you manually dispatch the workflow, after configuring Pages. To use it, enable GitHub Pages in repository Settings → Pages → Source → GitHub Actions. GitHub Pages availability for private repositories depends on the account plan. Publishing the website or making the repository public is a separate decision. No custom domain is claimed or changed.

## Features

- Electric blue and navy visual identity, using the original supplied EM monogram and artwork.
- Responsive home, service bento grid, concept gallery, studio, process, and contact sections.
- Reversible, staggered scroll entrances and exits with vertical movement, opacity, scale, and blur. Layout coordinates are independent of animation transforms to avoid feedback. Includes desktop pointer tilt, spotlight, magnetic buttons, and ambient service artwork animation.
- Reduced-motion support and visible content without JavaScript.
- Working project filters, accessible native dialogs, keyboard focus return, mobile navigation, and scroll progress.
- Contact links retained from the original portfolio. The inquiry form opens a prefilled email draft; it does not send or store submissions.

## Content and assets

`assets/brand-board.png` and `assets/project-directions.png` are the supplied images. SVG viewports display specific regions without modifying the source artwork. The home and service reference images are also preserved in `assets/` for design handoff. Some references are low-resolution screenshots, so their artwork retains that source resolution.

The four gallery images were reconstructed at 1536 × 1024 from the supplied references and encoded as WebP (about 100–242 KB each). They are standalone artwork without embedded category badges. The four gallery entries are explicitly identified as reference concept studies, not EM Studios client commissions. The three live project links are carried over from the original repository. External project availability was not independently verified. Replace the concept studies with original project images when ready.

Contact configuration is in `index.html` and `app.js`. Service dialog copy is in `app.js`. Layout, brand colors, and breakpoints are in `styles.css`. Google Fonts provides Inter and Orbitron with local system-font fallbacks.

## Verification

- JavaScript syntax checks and production build passed.
- Desktop browser visual review passed.
- 375px content viewport review passed without horizontal overflow.
- Mobile menu, service dialog, category filters, and scroll opacity checked in the browser.
- Email delivery and production hosting were not tested; the form only prepares a draft.

## Source

Original portfolio inspected at commit `916c95469a0d328144fd4616be4ba55d19b0c372`. This repository starts with a clean history and does not inherit the original site's Lovable binding, domain mapping, profile photo, CV, or deployment setup.
