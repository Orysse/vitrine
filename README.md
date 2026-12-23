# vitrine

[vitrine.abe.lc](https://vitrine.abe.lc): a small page about who I am. French at `/`, English at
`/en/`.

Static site built with [Astro](https://astro.build), packaged by Nix into an unprivileged nginx
image and served from my homelab's k3s cluster. No JS framework, no analytics.

## Layout

```
src/
  content.ts              the page's text: intro and entries (every string in fr and en)
  profile.ts              name, links, CV paths
  i18n.ts  dates.ts       UI strings, date formatting
  layouts/Base.astro      head and font
  views/Home.astro        the page for one language
  components/             Shape (the flat drawings), Piano, Contact
  scripts/house.ts        the walls: springs, dragging, which room is open, the URL hash
  scripts/fluid.ts        colours the TRUST film, in WebGL2
  scripts/piano.ts        the strings (Karplus-Strong)
  pages/                  index (fr), en/index, 404
  styles/page.css         palette, type, layout
simulation/               the TRUST case behind the film, and how to run it again
public/                   CV PDFs, one photo, the TRUST film, favicon
nginx.conf                image server config: CSP, /healthz, redirects from the old URLs
tests/e2e/                Playwright, Firefox + Chromium, against the production nginx
```

To change jobs, edit the entries in `src/content.ts`. A missing translation fails the build.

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

## Design

A Bauhaus house of sliding partitions. On a large screen the page is five flat planes in a pinwheel
that always fill the window; opening a room moves the four walls, and type is sized in container
units so it follows. Red, ochre, black, plaster, pink; Jost, self-hosted; titles in lower case.
A phone or tablet held upright gets the same house on another plan, one screen high, where the shapes
of the side room pick its entries. On other small screens, or without JS, the planes stack and
everything is visible.

The walls are damped springs and can be grabbed and thrown: the house settles in the layout nearest
to where the throw would land, and the disc and the orange spin on their own inertia. The convection in the
experience room was computed with TRUST (`simulation/`); the site replays its temperature field
(`public/convection.webm`) in five flat colours. Without WebGL2 the photograph stays. The piano has
no samples. Reduced motion stops the springs and shows a still of the film, which also has a pause button.

The CSP allows nothing inline: no `<style>`, no inline script, no `style=` in the HTML. Scripts set
styles through the CSSOM, which the CSP allows. The browsers of the e2e suite have no WebGL, so the
film itself is not covered there.

## Delivery

A tag `vX.Y.Z` builds the image and pushes `ghcr.io/orysse/vitrine:X.Y.Z` (and `:X.Y`); Renovate
opens the bump in homelab-cluster and Flux deploys it. The image keeps port `8080` and
`/healthz`.
