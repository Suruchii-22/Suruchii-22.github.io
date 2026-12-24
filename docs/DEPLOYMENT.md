# Deployment and recovery

The first verified release is [2a21322](https://github.com/Suruchii-22/Suruchii-22.github.io/commit/2a2132291536d2a2cbbc2273ade984d212f5225f). Its [Actions run](https://github.com/Suruchii-22/Suruchii-22.github.io/actions/runs/51141973542) verified the published homepage digest. Check for newer verified releases before rolling back.

The [Deploy portfolio workflow](../.github/workflows/deploy.yml) targets a user site at the domain root. In **Settings → Pages**, choose **GitHub Actions**. Push to `main` or run the workflow manually on `main`. CI installs Playwright Chromium. After the production build, `npm run pages` applies the HTML policy, includes third-party notices and checks the files for upload. Rebuild before switching back to Vite preview.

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
  G -->|Yes| H[Upload frontend/dist only]
  H --> I[Deploy to GitHub Pages]
  I --> J[Compare live HTTPS homepage digest]
```

<details>
<summary>Updating content, releasing changes and recovering a release</summary>

1. Edit `frontend/src/volumes.json` for book labels and `frontend/src/chapters.tsx` for project articles. Preserve the seven unique route IDs and three printed chapter labels per volume. Add related projects within the appropriate chapter. Restart Vite after editing shelf data.
2. For a resume update, inspect the PDF visually and check extracted text, annotations and metadata. Replace only `frontend/public/resume/Suruchi_Resume.pdf`. Verify its SHA-256 and update the approved digest in `frontend/scripts/check.test.mjs`. Published Git history retains previous versions.
3. Review Dependabot changes and license notices. Run `npm ci`, audit, lint, type checks, Node tests and browser tests before merging. Preserve Three.js r165 compatibility and review upstream source changes before replacing any archived hashes.
4. Stage only intended files, inspect `git diff --cached`, commit with a descriptive message and push the reviewed branch. A merge or push to main starts delivery.
5. Open **Actions → Deploy portfolio** and inspect the failed step. Retry transient failures using **Re-run failed jobs**. A failed post-deploy check can occur after publication. Check the site before retrying.
6. Record the last verified deployment SHA from the GitHub Pages environment. For a faulty single commit, run `git revert <bad-commit-sha>` on an up-to-date branch, review and test the inverse change, then merge it to main. Keep previous commits and verify the new deployment.

</details>
