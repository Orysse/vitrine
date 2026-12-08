# vitrine

[vitrine.abe.lc](https://vitrine.abe.lc): my CV, expanded into a single page. Who I am, what I
have built, the technical choices behind it. French at `/`, English at `/en/`.

Static site built with [Astro](https://astro.build), packaged by Nix into an unprivileged nginx
image and served from my homelab's k3s cluster. No client JS framework (one 600-byte module),
no analytics.

## Layout

```
src/
  content.config.ts       schemas: works, education, interests (every string in fr and en)
  content/works.yaml      the five fiches: forge, cea, redpill, homelab, atelier
  content/education.yaml  content/interests.yaml (the beer line, with its "now")
  content/brews.yaml      the brew in progress, shown on /brassin/ and /en/brew/
  profile.ts              name, links, CV paths, what I am looking for
  i18n.ts                 UI strings, t(lang, key), path(lang)
  dates.ts  tools.ts      date formatting; the 30 marquee logos
  layouts/Base.astro      head, fonts, CSS, the one script
  components/             Hero, Works, Work, Education, Marquee, Beer, Brew, Footer
  views/Home.astro        the page for one language
  pages/                  index (fr), en/index, 404, brassin/ and en/brew/
  styles/                 tokens.css (palette, type), page.css
  scripts/hash-open.ts    opens the fiche named by the URL hash; opens all of them to print
public/                   CV PDFs, logos, placeholder photos, favicon
nginx.conf                image server config: CSP, /healthz, redirects from the old URLs
tests/dist/               node:test on the built HTML
tests/e2e/                Playwright, Firefox + Chromium, against the production nginx
```

Content edits are in `src/content/` and `src/profile.ts`; the schemas reject a missing
translation, a malformed date, or an impact figure that is not in its title, at build time.

## Commands

```sh
nix develop               # node, Playwright browsers
npm install
npm run dev               # http://localhost:4321, live reload
npm run build             # astro check + static build in dist/
npm test                  # node:test on dist/ (run the build first)
npm run e2e               # Playwright against `nix run .#preview`

nix build                 # the site, reproducibly
nix build .#image         # the OCI image (docker-archive)
nix run .#preview         # production build behind the image's nginx, on :8080
nix flake check
```

Nix only sees git-tracked files: `git add` new files before `nix run` or `nix build`.

To update the CV, rebuild it in the CV repository and copy the two PDFs into `public/cv/`.
The two photos on the Forge fiche are placeholders (`public/img/placeholder-*.svg`): replace
them and set `placeholder: false` in `works.yaml`.

## Design

"Broadside": the page reads like a printed bill. Newsprint paper (`--paper`) with a light grain,
warm ink, one vermilion (`--signal`) for numbers and the open work. League Gothic for the poster
type (the name, work names, impact titles), Bevan for section heads, Archivo Narrow for text, all
self-hosted. Heavy 5px rules between sections, double-ruled frames around the homelab flow. Light
mode only. The CSP allows nothing inline, so there is no `<style>`, no inline script and no
`style=` anywhere.

Motion (`scripts/layers.ts`): the hero holds while the experience slides over it, then each
section's content arrives a little late and settles. Reduced motion turns it off; without JS the
page scrolls flat.

## Beer

The home page's beer section links to Untappd (`profile.links.untappd`), where the beers are
rated, and to the brew page: `/brassin/` and `/en/brew/`, built from `content/brews.yaml` (the first
entry is shown). To change the brew, edit that file and tag a release.

## Delivery

A tag `vX.Y.Z` builds the image and pushes `ghcr.io/orysse/vitrine:X.Y.Z` (and `:X.Y`); Renovate
opens the bump in homelab-cluster and Flux deploys it. The image keeps port `8080` and
`/healthz`.
