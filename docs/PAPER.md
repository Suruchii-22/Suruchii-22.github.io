# Introduction

The [registered ThreeDPaper bundle](https://threeui.com/source-code/3d-paper.json) is stored byte-for-byte under Brotli compression in [the vendor directory](../frontend/vendor/threeui/3d-paper.json.br). The [ThreeUI MIT license](../frontend/vendor/threeui/LICENSE) and bundled Three.js license header are retained. Run `npm run typecheck` or `npm run build` from the repository root to verify the six UTF-8 source digests before generation.

| Registered file | SHA-256 matched |
| --- | --- |
| src/shaders/3d-paper/sources/3d-paper.html | 8ec1b71c0dbcafbadf908100ae2a08045d0a1087c00a09d28245ef19366c7353 |
| src/shaders/3d-paper/sources/3d-paper-site-of-the-year.html | fdef93fa96a3927430ef35411af70568c56b9488921aead8f36be36800689b7d |
| src/shaders/3d-paper/sources/3d-paper-japanese.html | 4e929b9c3feaa635c6bc45e5c556243395318d4d7feb4d6a85190768b3b9f738 |
| src/shaders/3d-paper/sources/3d-paper-certificate.html | 0cb83da723e1a54f1a2e1124bc26a27d608afc3ba42ec0b116807e2e2ae5fb32 |
| src/shaders/3d-paper/ThreeDPaper.tsx | c2c8d1e9a0baf69c9e477e270ccde0254d6270918c106b62dffb5c7931223b20 |
| src/shaders/threeui.css | efe4447139f1358dd8e9be68edf6fa46cbefbd1de423a4d6c439ca61d2c8eccf |

The unmodified Site of the Year source rendered in Edge and responded to a drag with Three.js revision 149. [The build script](../frontend/scripts/paper.mjs) selects that variant and narrows its React wrapper to one source. It removes the demo backdrop and remote fonts, embeds local Inter and uses [the portfolio drawing function](../frontend/scripts/identity.mjs) on the original canvas. The original mesh, shaders, lighting and drag calculations stay in the sandbox. The r165 shelf retains its own frame.

The entrance updates one texture at up to 24 Hz for 1.5 seconds. Reduced motion and returning visits within the same page skip it. The wrapper releases the frame when hidden or offscreen. A text alternative remains available if rendering fails. The parent accepts readiness only from its own sandbox frame. CSP allows the exact generated scripts by digest.

[Cover.tsx](../frontend/src/Cover.tsx) and [cover.css](../frontend/src/cover.css) handle the portrait, greeting, responsive composition and fallback. Only the two metadata-stripped WebP derivatives are used. The original and reference sketch stay outside the repository. The shield opens the public admin entry, which fails closed until the approved Worker origin is configured.
