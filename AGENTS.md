# Good Hands Website — Project Instructions

## Project overview

- Good Hands is a five-page public website for Peter Pro Handyman, plus a private Firebase content editor at `/signin`. The admin editor at `/signin` manages reviews and services; About content is static HTML; only Services and Reviews are managed through Firestore.
- Public pages are in `public/`: `index.html` (Home), `about.html`, `reviews.html`, `services.html`, `contact.html`, and the private `admin.html` editor.
- The site uses vanilla HTML, CSS, and JavaScript. Firebase modular SDK modules load from Google’s CDN; keep the project free of build tooling and added packages unless requested.
- Shared styles live in `public/assets/css/style.css`; page-specific styles live in `home.css`, `about.css`, `services.css`, `reviews.css`, `contact.css`, and `admin.css` in the same directory. Shared behavior lives in `public/assets/js/main.js`. Firebase setup is in `public/assets/js/firebase-config.js`, `public/assets/js/firebase-core.js`, `public/assets/js/firebase-client.js`, and `public/assets/js/content.js`. Owner-supplied site photos are stored in `public/assets/images/`; fonts load from Google Fonts.

## Design direction

Preserve the existing **Modern Independent Craftsman** identity: warm, welcoming, premium but approachable, with a forest-green and linen foundation, clay accents, heritage-inspired serif headings, and uncluttered layouts. Keep the existing visual language and heading hierarchy unless a focused, clearly justified improvement calls for a change. Avoid generic blue palettes, gratuitous gradients, and cookie-cutter layouts. Favor natural imagery, strong hierarchy, generous whitespace, and responsive, accessible execution.

### Existing CSS tokens (`:root` in `public/assets/css/style.css`)

| Token | Value | Current role |
| --- | --- | --- |
| `--forest` | `#293b31` | Primary dark green |
| `--forest-deep` | `#202f27` | Deeper green for announcement/footer |
| `--linen` | `#f5f0e6` | Warm tinted surfaces |
| `--paper` | `#fbf9f4` | Main page background/cards |
| `--clay` | `#c36d49` | Main warm accent |
| `--clay-dark` | `#a95535` | Darker accent/hover |
| `--marigold` | `#e7ad35` | Golden highlight |
| `--sage` | `#858c72` | Muted green accent (defined; currently little/no use) |
| `--ink` | `#28312b` | Main text |
| `--muted` | `#73786f` | Secondary text |
| `--line` | `#ded8cc` | Borders and dividers |
| `--font-heading` | `"Lora", Georgia, serif` | Display and section headings |
| `--font-body` | `"Manrope", Arial, sans-serif` | Body and interface text |
| `--container` | `1160px` | Maximum content width |
| `--shadow` | `0 22px 60px rgba(35, 45, 37, .12)` | Elevated image/card shadow |

The stylesheet does not define a spacing scale. Current layout uses direct values and `clamp()`: desktop `.section` vertical padding is `112px`, mobile is `76px`; `.container` is max `1160px` with `56px` total side allowance, reduced to `38px` on mobile. Preserve these patterns and centralize new repeated values when useful instead of inventing a conflicting token system.

### Existing type sizing and hierarchy

- Body default is `15px` with `1.75` line-height. Many component descriptions are currently smaller (`8–14px`); do not copy those small sizes for new main copy. Prefer approximately `17px` body text, `15–17px` secondary descriptions, `15–16px` navigation, and `12–14px` small labels, while preserving compact existing branding details where appropriate.
- Page and hero `h1` use Lora with responsive `clamp()` sizing (roughly `48–82px`); section `h2` commonly range around `37–55px`; component `h3` sizes are typically `20–25px`.
- Keep semantic heading order and readable line lengths on desktop and mobile.

## Engineering and collaboration

- Inspect the relevant page, shared CSS, and JavaScript before changing behavior or presentation. Prefer small, focused, reviewable edits and reuse shared patterns.
- Use semantic HTML, accessible names, keyboard-operable controls, visible focus treatment, appropriate contrast, and reduced-motion support. Maintain responsive behavior at the existing `900px` and `700px` breakpoints unless evidence supports a targeted adjustment.
- Keep JavaScript modular and easy to follow. Avoid duplicated functionality and styles.
- Optimize images and page performance. If replacing remote media, use appropriately optimized, licensed assets; do not add dependencies without approval.
- Never present placeholder business details, service claims, or testimonials as verified facts. Confirm owner-supplied details before treating them as real.
- Explain the approach before substantial changes. Do not make broad redesigns for a targeted request. Run relevant checks after implementation when requested or appropriate, and report results and limitations.

## Existing project notes

- `README.md` documents the public site structure, Firebase editor, local development workflow, and contact behavior. Service and business details are owner-supplied.
- The site shows a Taskrabbit track record of 150+ completed jobs and 60+ five-star reviews, with a direct profile link. Do not invent or reproduce customer review quotes. The home page also links to this profile.
- Contact email is `peterprohandyman@gmail.com`; the contact form opens a `mailto:` to that address rather than submitting to a service. The displayed phone number is `(619) 218-3137`. Firebase browser configuration is in `public/assets/js/firebase-config.js`; the root `.env` is for local project values and must stay outside `public/`. Firestore and Storage rules are maintained at the repository root.
- Service examples require owner review for actual capabilities, licensing, insurance, and service area.
- `firebase.json` maps `/signin` to `admin.html`. The admin page uses verified email/password sign-in and exposes Edit Services and Edit Reviews links only to the owner email; Firestore and Storage rules must remain the authority for write access. Cloud Storage requires the Firebase Blaze pay-as-you-go plan.
