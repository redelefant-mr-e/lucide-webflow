# Lucide → Webflow Icon Converter

Search [Lucide](https://lucide.dev/) icons, adjust size and stroke width, and copy paste-ready embed code for [Webflow](https://webflow.com/).

**Live app:** [redelefant-mr-e.github.io/lucide-webflow](https://redelefant-mr-e.github.io/lucide-webflow/)

## Quick start (local)

```bash
npm install
npm run dev
```

Open **http://localhost:5173** in your browser. The app loads icons from the pinned `lucide-static` CDN (no deploy required).

## How to use

1. **Search** — type an icon name or keyword (e.g. `heart`, `arrow`, `menu`).
2. **Select** an icon from the grid.
3. Adjust **Size** (px) and **Stroke width**.
4. Choose **Output format**:
   - **SVG + CSS** — for Webflow’s custom SVG / code editor ([inline SVG + style pattern](http://inline-svg.webflow.io/))
   - **SVG only** — for a Webflow **Embed** element
5. Click **Copy embed code** and paste into Webflow.

### Color in Webflow

Icons use `stroke="currentColor"`. Set the parent element’s **text color** in Webflow to change the icon color.

### Non-scaling stroke

When enabled, paths get `vector-effect="non-scaling-stroke"` so stroke width stays consistent when the SVG is scaled (recommended for design systems).

## Webflow paste targets

| Format    | Where to paste                          |
|-----------|-----------------------------------------|
| SVG + CSS | Custom SVG code editor / inline SVG     |
| SVG only  | **Embed** component (Add panel → Embed) |

## Lucide version

Icons are loaded from `lucide-static` **v1.16.0** (see `LUCIDE_VERSION` in [`src/lucide.ts`](src/lucide.ts)). To update:

1. Change `LUCIDE_VERSION` to match [npm lucide-static](https://www.npmjs.com/package/lucide-static).
2. Restart the dev server.

## Scripts

| Command         | Description              |
|-----------------|--------------------------|
| `npm run dev`   | Start local dev server   |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview production build |

## Deploy to GitHub Pages

This repo deploys automatically on push to `main` via [GitHub Actions](.github/workflows/deploy.yml).

1. Push code to [github.com/redelefant-mr-e/lucide-webflow](https://github.com/redelefant-mr-e/lucide-webflow).
2. In the repo: **Settings → Pages → Build and deployment → Source** → choose **GitHub Actions**.
3. After the workflow completes, the site is live at **https://redelefant-mr-e.github.io/lucide-webflow/**

## Requirements

- Node.js 18+
- Internet connection (icons load from jsDelivr CDN)

## License

Lucide icons are [ISC licensed](https://github.com/lucide-icons/lucide/blob/main/LICENSE).
