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

React 19, TypeScript, Vite 8 and CSS power the site. ThreeUI Community uses Three.js r165 and WebGL. Hairline provides the interactive SVGs. The optional notification service uses Cloudflare Workers, a Durable Object and Resend.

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
  W -->|Accepted| E[Resend]
  E --> O[Portfolio owner]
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
node --test scripts/check.test.mjs worker/notify.test.mjs
npm test
npm run build
```

## Deployment

Pushes to `main` run [GitHub Actions](https://github.com/Suruchii-22/Suruchii-22.github.io/actions/workflows/deploy.yml). After checks pass, the workflow packages only `dist/` for Pages and verifies the homepage over HTTPS. See [release and recovery](docs/DEPLOYMENT.md).

The [notification Worker](worker/README.md) deploys separately. Without an approved Worker origin the site sends no events. When enabled, an explicit download sends a random request ID. A temporary keyed network identifier limits abuse. No visitor details appear in the email. Direct PDF views bypass the Worker.

## Author and credits

**Suruchi** · [GitHub](https://github.com/Suruchii-22) · [LinkedIn](https://www.linkedin.com/in/suruchi-cse27/) · [Email](mailto:suruchii.cse@gmail.com)

The bookshelf adapts Meng To’s [ThreeUI Community](https://github.com/MengTo/threeui) with [Three.js](https://threejs.org/). [Hairline](https://github.com/lucasmarkes/hairline) is by Lucas Marques. See the [ThreeUI license](vendor/threeui/LICENSE), [asset terms](vendor/threeui/ASSET-LICENSES.md), [font notices](vendor/threeui/FONT-LICENSES.md) and [deployed notices](https://suruchii-22.github.io/notices.txt) for third-party terms.
