# Suruchi — Interactive Developer Portfolio

**Agentic AI • Full-Stack Development • Software Engineering**

An interactive developer portfolio presenting my engineering journey, AI agents, full-stack applications and technical experience through a three-dimensional digital library.

[Featured projects](#featured-projects) · [Architecture](#system-architecture) · [Run locally](#local-installation) · [Contact](#author)

[![React](https://img.shields.io/badge/React-19-253343?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-r165-222222?logo=threedotjs)](https://threejs.org/)
[![Hairline](https://img.shields.io/badge/Hairline-SVG-975031)](https://github.com/lucasmarkes/hairline)
[![Vite](https://img.shields.io/badge/Vite-8-5742A8?logo=vite&logoColor=white)](https://vite.dev/)
[![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-Actions-282A31?logo=github)](.github/workflows/deploy.yml)

![Desktop homepage with seven illustrated books on the interactive shelf](docs/images/portfolio-home.webp)

## About the portfolio

Each volume tells a different part of my story. Start with **The Engineer** for my background, open **AtlasAI** to see where a travel agent pauses for human approval, or jump straight to **Full-Stack Engineering** for application work. The project index offers the same seven chapters without the 3D view.

### Interactive bookshelf

Select a book using the shelf controls, arrow keys or a focused mouse wheel. Choose **Open**, rotate the book, turn its pages and follow **Read chapter**. Escape closes the detail view or returns from a chapter. **Explore My Work** opens the index directly.

| Browse the collection | Inside AtlasAI |
|---|---|
| ![Bookshelf controls](docs/images/interactive-bookshelf.webp) | ![Open AtlasAI volume and chapter controls](docs/images/open-book.webp) |

<details>
<summary>Chapter, illustration and mobile previews</summary>

![AtlasAI article and interactive schematic](docs/images/atlasai-project.webp)

<p align="center">
  <img alt="Pointer-responsive Hairline relay" src="docs/images/hairline-relay.webp" width="31%">
  <img alt="Mobile homepage" src="docs/images/mobile-preview.webp" width="26%">
  <img alt="Mobile book selector" src="docs/images/mobile-shelf.webp" width="26%">
</p>

</details>

## Featured projects

These stacks belong to the linked projects. The portfolio itself runs as a static browser application.

| Repository | What I built | Technologies |
|---|---|---|
| [AtlasAI — Autonomous Travel Agent](https://github.com/Suruchii-22/Atlas-AI) | Tracks itinerary changes, selects travel tools and requests approval before booking. | Python, LangGraph, Pydantic, ChromaDB, Streamlit |
| [Weather AI Agent](https://github.com/Suruchii-22/Weather-AI-Agent) | Checks forecasts and air quality, then explains rule-based alerts. | Python, LangGraph, SQLite, Pydantic, Streamlit |
| [Roomble — Property Dealer Platform](https://github.com/Suruchii-22/Roomble) | Connects property search and reviews with real-time tenant and landlord messaging. | React, Node.js, Express, MongoDB, Socket.io |
| [YatraYug — Travel Agency Application](https://github.com/Suruchii-22/Travel-Agency) | Takes travellers from package discovery to enquiries and reservation tracking. | Python, Django, SQLite, Bootstrap |
| [Foodie — Food Ordering Platform](https://github.com/Suruchii-22/Foodie) | Responsive ordering, menu and table reservation interfaces. | JavaScript, HTML, CSS, Bootstrap |
| [Library Management System](https://github.com/Suruchii-22/Library-Management-System) | Manages circulation, record editing and fines across persistent files. | C++, Object-Oriented Programming, File Storage |

## Technology stack

| Layer | Implementation |
|---|---|
| Interface | React 19, TypeScript, CSS, Inter and Manrope |
| Bookshelf | ThreeUI Community, Three.js r165, WebGL and a same-origin frame |
| Illustrations | Hairline React components and interactive SVG |
| Delivery | Vite 8, npm lockfile, GitHub Actions and GitHub Pages |
| Checks | Biome, TypeScript, Node test runner, Playwright and axe |

## System architecture

```mermaid
flowchart LR
  V[Visitor] --> B[Browser]
  P[GitHub Pages] -->|Static files| B
  B --> R[React app]
  D[Volume data] --> R
  D --> G[Shelf generator]
  G --> F[Local ThreeUI document]
  R --> H[Hero and index]
  R --> C[Chapters]
  C --> I[Hairline SVG]
  R --> S[Scene component]
  S <-->|Frame and validated messages| F
  F --> W[Three.js and WebGL]
  P --> A[Fonts and resume]
  A --> B
```

<details>
<summary>Rendering and navigation</summary>

### Application rendering workflow

```mermaid
flowchart TD
  A[Page request] --> B[HTML]
  B --> C[Styles and fonts]
  B --> D[React initialization]
  D --> E{Route}
  E -->|Home| F[Hero and reserved shelf]
  E -->|Work| I[Volume index]
  E -->|Chapter| J[Article and lazy SVG]
  F --> I
  F --> K{Motion enabled on first load?}
  K -->|Yes| L[Individual letters settle]
  L --> M[Load ThreeUI and initialize Three.js]
  K -->|No| M
  M -->|WebGL ready| N[Interactive shelf]
  M -->|Unavailable| I
```

### Project navigation

```mermaid
flowchart LR
  H[Homepage] -->|Explore My Work| I[Project index]
  H --> S[Interactive shelf]
  S --> B[Select a book]
  B --> O[Open and turn pages]
  O -->|Read chapter| P[Project details]
  I --> P
  P --> G[GitHub repository]
  P -->|Back to bookshelf| S
  H --> R[Resume download]
  H --> C[Contact]
  C --> E[Email or LinkedIn]
```

</details>

<details>
<summary>Source distribution and directory guide</summary>

```mermaid
pie showData
  title Application source by nonblank line count
  "CSS" : 723
  "TypeScript including TSX" : 690
  "HTML" : 56
```

Counted nonblank physical lines in authored CSS, TS and TSX under `src/`, plus the two HTML entry points. The count excludes JSON data, tools, tests, generated files, dependencies and vendored code. It measures source lines, independent of bundle size.

| Path | Responsibility |
|---|---|
| `src/portfolio.tsx`, `src/HeroName.tsx` | Hash navigation, hero, accessible index and motion |
| `src/volumes.json`, `src/chapters.tsx` | Book metadata, articles, links and contact actions |
| `src/Scene.tsx`, `src/Illustration.tsx` | WebGL frame and chapter illustrations |
| `studies/`, `src/main.ts` | Standalone Hairline gallery |
| `vendor/threeui/` | Original Community sources, licensing and attribution |
| `public/`, `scripts/` | Static assets, integrity checks and build steps |
| `tests/`, `.github/` | Browser checks, delivery workflow and Dependabot |
| `docs/images/` | Optimized screenshots from the local production build |

</details>

## Performance and optimisation

The hero reserves space for the shelf while seven letters settle. WebGL initialization follows the entrance. Chapters load one Hairline illustration at a time. The shelf pauses when hidden or offscreen, caps pixel density and releases renderer resources on teardown.

**Local lab sample · 22 December 2026 UTC** — Lighthouse 12.8.2, headless Edge at 1440 × 1000, software WebGL, default simulated throttling, local Vite production preview. A single run cannot predict real visitor performance. The main bottleneck was shelf startup after the first content appeared.

| Performance | Accessibility | Best practices | SEO | LCP | CLS | Total blocking time |
|---:|---:|---:|---:|---:|---:|---:|
| 46 | 100 | 100 | 100 | 1.85 s | 0.00036 | 18,502 ms |

## Accessibility and browser compatibility

The name remains one accessible heading during the entrance. Reduced motion skips the entrance and disables chapter pointer motion. The keyboard-accessible index remains available when WebGL fails. The artwork supplements text descriptions.

Local checks cover desktop Chromium browsers, mobile emulation, keyboard navigation and a sampled axe scan. The 3D view requires WebGL 2. Physical iOS and Android devices, Firefox and Safari still need separate checks.

## Security and privacy

The site has no application accounts, backend, analytics or contact database. Email actions use the visitor’s mail client. Scripts, fonts and illustrations load locally. The frame bridge checks origin, source and known chapter IDs. Build checks verify the archived renderer and the public PDF. See [responsible disclosure](SECURITY.md).

GitHub Pages receives an HTML content policy during packaging. The Vite preview also supplies HTTP response headers. Pages does not apply the preview’s `_headers` rules. In particular, the HTML policy cannot enforce framing restrictions. Never put credentials in a Vite variable, public asset or client bundle.

## Local installation

Use Node.js 24 LTS and npm. The default local browser tests use Microsoft Edge.

```sh
git clone https://github.com/Suruchii-22/Suruchii-22.github.io.git
cd Suruchii-22.github.io
npm ci
npm run dev
```

Open the address printed by Vite. Try `/#work`, `/#atlasai` and `/studies/`. Hash navigation keeps chapter refreshes on the root HTML document.

### Development commands

| Command | Purpose |
|---|---|
| `npm run lint` | Check application and test code with Biome |
| `npm run typecheck` | Check TypeScript without emitting files |
| `node --test scripts/check.test.mjs` | Verify volume data, ThreeUI and resume integrity |
| `npm audit` | Review known dependency advisories |
| `npm test` | Build and test the local preview on port 4274. Stop other Vite previews first. |
| `npm run build` | Generate the shelf and build both site entries into `dist/` |
| `npx vite preview` | Inspect the standard production build locally |

### Production build and GitHub Pages

The [Deploy portfolio workflow](.github/workflows/deploy.yml) targets a user site at the domain root. In **Settings → Pages**, choose **GitHub Actions**. Push to `main` or run the workflow manually on `main`. CI installs Playwright Chromium. After the production build, `node scripts/pages.mjs` applies the HTML policy, includes third-party notices and checks the files for upload. Rebuild before switching back to Vite preview.

```mermaid
flowchart TD
  A[Local edit and commit] --> B[Push main]
  B --> C[GitHub Actions]
  M[Manual run on main] --> C
  C --> D[Checkout and npm ci]
  D --> E{Audit, lint, types and tests pass?}
  E -->|No| X[Stop before deployment]
  E -->|Yes| F[Production build]
  F --> G{Artifact valid?}
  G -->|No| X
  G -->|Yes| H[Upload dist only]
  H --> I[Deploy to GitHub Pages]
  I --> J[Compare live HTTPS homepage digest]
```

<details>
<summary>Updating content, releasing changes and recovering a release</summary>

1. Edit `src/volumes.json` for book labels and `src/chapters.tsx` for project articles. Preserve the seven unique route IDs and three printed chapter labels per volume. Add related projects within the appropriate chapter. Restart Vite after editing shelf data.
2. For a resume update, inspect the PDF visually and check extracted text, annotations and metadata. Replace only `public/resume/Suruchi_Resume.pdf`. Verify its SHA-256 and update the approved digest in `scripts/check.test.mjs`. Published Git history retains previous versions.
3. Review Dependabot changes and license notices. Run `npm ci`, audit, lint, type checks, Node tests and browser tests before merging. Preserve Three.js r165 compatibility and review upstream source changes before replacing any archived hashes.
4. Stage only intended files, inspect `git diff --cached`, commit with a descriptive message and push the reviewed branch. A merge or push to main starts delivery.
5. Open **Actions → Deploy portfolio** and inspect the failed step. Retry transient failures using **Re-run failed jobs**. A failed post-deploy check can occur after publication. Check the site before retrying.
6. Record the last verified deployment SHA from the GitHub Pages environment. For a faulty single commit, run `git revert <bad-commit-sha>` on an up-to-date branch, review and test the inverse change, then merge it to main. Keep previous commits and verify the new deployment.

</details>

## Author

**Suruchi** · [GitHub](https://github.com/Suruchii-22) · [LinkedIn](https://www.linkedin.com/in/suruchi-cse27/) · [Email](mailto:suruchii.cse@gmail.com)

## Credits and licensing

The bookshelf adapts Meng To’s [ThreeUI Community](https://github.com/MengTo/threeui) with [Three.js](https://threejs.org/). The original [MIT notice](vendor/threeui/LICENSE), [asset terms](vendor/threeui/ASSET-LICENSES.md) and [font notices](vendor/threeui/FONT-LICENSES.md) accompany the archived source. Lucas Marques’s [Hairline](https://github.com/lucasmarkes/hairline) powers the SVG studies. Inter and Manrope are distributed through Fontsource under the SIL Open Font License.

The Pages artifact includes third-party licenses in `notices.txt`. Those licenses cover their respective components. No blanket license is granted for the portfolio, personal materials, resume or institutional marks.
