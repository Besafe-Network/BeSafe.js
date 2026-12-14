# Publishing setup — besafe.js

The workflow in `.github/workflows/publish.yml` publishes to npm automatically
whenever a `v*` tag is pushed (or when run manually via *Actions → Publish to
npm → Run workflow*).

## One-time setup

### 1. Create an npm access token

1. Log in to <https://www.npmjs.com> → **Access Tokens** → **Generate New Token**
   → **Granular Access Token**
2. Configure:
   - **Permissions:** Read and write
   - **Packages and scopes:** select only the `besafe.js` package
   - **Expiration:** up to you — granular tokens expire after at most 1 year;
     note the date, publishing will start failing when it lapses
3. Copy the token (shown once).

### 2. Add the token to GitHub

Repo **Besafe-Network/BeSafe.js** → **Settings → Secrets and variables →
Actions** → **New repository secret**:

- **Name:** `NPM_TOKEN`
- **Value:** the token from step 1

### Alternative: npm trusted publishing (OIDC, no token)

npm also supports tokenless trusted publishing. On
<https://www.npmjs.com/package/besafe.js/access> you can link this repo +
workflow file as a trusted publisher, then the `NODE_AUTH_TOKEN` env var can be
removed entirely. Requires npm CLI ≥ 11.5.1 in the workflow
(`npm install -g npm@latest` before publish). The token setup above is the
well-trodden path; either works.

## Cutting a release

```bash
# 1. bump the version (pick one), commit the resulting change, push
npm version patch   # or minor / major — or edit package.json manually
# 2. tag exactly that version with a leading v, push the tag
git tag v1.0.1
git push origin v1.0.1
```

The workflow verifies the tag matches `package.json` — a mismatch aborts before
anything is uploaded. npm versions are immutable: `1.0.0-patch` is already
published and can never be overwritten, so every release needs a new version
number.

> Note: `npm publish` runs `prepublishOnly` automatically, which rebuilds
> `dist/` — the workflow also builds explicitly so build failures surface
> before the publish step.

## Provenance

The publish step uses `--provenance`, which links the published package to this
repository and the exact workflow run that built it (visible as a provenance
badge on npm). Provenance requires the GitHub repository to be **public** — if
it is private, remove the flag from the publish command.

## After publishing

```bash
npm view besafe.js version
npm install besafe.js
```
