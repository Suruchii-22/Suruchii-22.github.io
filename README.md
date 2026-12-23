# Suruchi — Interactive Developer Portfolio

**[Live portfolio ↗](https://suruchii-22.github.io/)**

## Overview

Seven books tell the story of my work in agentic AI and full-stack engineering. Open a volume to explore its pages, or jump straight to a case study through the [project index](https://suruchii-22.github.io/#work).

## Preview

![Suruchi’s portfolio homepage and seven illustrated books](docs/images/portfolio-home.webp)

## Key features

- Browse the Three.js shelf using touch, keyboard or pointer controls. The text index also works without WebGL.
- Follow the design of [AtlasAI](https://suruchii-22.github.io/#atlasai), explore weather alerts and review full-stack applications.
- Interact with Hairline SVG illustrations in responsive chapters that respect reduced motion.
- [View the résumé](https://suruchii-22.github.io/resume/Suruchi_Resume.pdf?v=bc13d4aea065) or download it directly through the portfolio.
- Optional email alerts report a download request. They cannot confirm a save or a read.

## Technology stack

React 19, TypeScript, Vite 8 and CSS power the site. ThreeUI Community uses Three.js r165 and WebGL. Hairline provides the interactive SVGs. The backend uses Cloudflare Workers, D1, a SQLite-backed Durable Object and Google Apps Script MailApp.

## Project management and alerts

The Admin shield opens the project studio at `/admin/` once configured. A Cloudflare Worker verifies Google sign-in against the server’s `ADMIN_EMAIL` and the bound Google account ID. Sessions, project editing and backup downloads remain on the Worker. Publishing updates the relevant project volume when it is next opened. Only published records appear in the public API.

The optional download handler sends a random event ID to a rate-limited Worker. Signed requests go to MailApp. The PDF downloads independently, even when email is unavailable.

## System architecture

```mermaid
flowchart LR
  V[Visitor] --> P[GitHub Pages]
  P --> R[React portfolio]
  R --> T[ThreeUI and Three.js]
  R --> H[Hairline SVG]
  R --> D[Resume download]
  D --> PDF[Static PDF]
  D -. Optional async request .-> W[Worker and quota]
  W -->|Accepted| E[Apps Script MailApp]
  E --> O[Portfolio owner]
  O -->|Google sign-in| A[Project administration]
  A --> DB[(D1)]
  R -. Published projects .-> A
```

## Local development

Use Node.js 24 LTS and npm. The local browser suite uses Microsoft Edge.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Run the following checks before publishing.

```sh
npm run lint
npm run typecheck
node --test scripts/check.test.mjs worker/notify.test.mjs admin/admin.test.mjs
npm test
npm run build
```

## Deployment

Pushes to `main` run [GitHub Actions](https://github.com/Suruchii-22/Suruchii-22.github.io/actions/workflows/deploy.yml). After checks pass, the workflow packages only `dist/` for Pages and verifies the homepage over HTTPS. See [release and recovery](docs/DEPLOYMENT.md).

For local Worker development, copy `admin/.env.example` to the ignored `admin/.env`. Store production values in Worker secrets. The two Workers deploy separately. Pages enables each integration only after its verified HTTPS origin is configured.

## Author and credits

**Suruchi** · [GitHub](https://github.com/Suruchii-22) · [LinkedIn](https://www.linkedin.com/in/suruchi-cse27/) · [Email](mailto:suruchii.cse@gmail.com)

The bookshelf adapts Meng To’s [ThreeUI Community](https://github.com/MengTo/threeui) with [Three.js](https://threejs.org/). [Hairline](https://github.com/lucasmarkes/hairline) is by Lucas Marques. See the [ThreeUI license](vendor/threeui/LICENSE), [asset terms](vendor/threeui/ASSET-LICENSES.md), [font notices](vendor/threeui/FONT-LICENSES.md), [Lucide](https://lucide.dev/license), [JOSE license](admin/JOSE-LICENSE.txt) and [deployed notices](https://suruchii-22.github.io/notices.txt) for third-party terms.
