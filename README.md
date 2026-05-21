# MeowDex — Landing + Discover

A two-page static site with a warm, high-end dark aesthetic:

- `index.html` — landing page (hero, workflow, capabilities, metrics, security)
- `mydex-redesign.html` — product Discover page (news feed, AI Cat panel, stock + crypto + macro tabs)
- `app.html` — alternate product layout (sidebar + intelligence hero)
- `styles.css` — single stylesheet shared across all pages
- `script.js` — canvas particle background + tab filter for the discover page
- `assets/` — local logo mark, AI cat SVG, custom cursor

## Run locally

It's a static site. Either:

```bash
# Option A: just open the file
open index.html

# Option B: any static server (recommended for relative paths)
npx serve .
# then open http://localhost:3000
```

## Deploy on GitHub Pages

Push to GitHub, then in the repo **Settings → Pages**:

- Source: **Deploy from a branch**
- Branch: **main** / `(root)`

The site will be live at `https://<user>.github.io/<repo>/`.

## Wire up live news (OpenNews + OpenTwitter MCPs)

The Discover page (`mydex-redesign.html`) currently ships with sample news cards. To make them live, connect the two 6551 MCPs as data sources:

```bash
# Install the two skills/MCPs
npx skills add https://github.com/6551Team/opennews-mcp --skill opennews
npx skills add https://github.com/6551Team/opentwitter-mcp --skill opentwitter
```

These MCPs run as **server-side** services — a static page can't call them directly. You have two integration paths:

### Path A — Backend renders the cards (recommended)

Run a tiny Node server (or Cloudflare Worker / Vercel function) that:

1. Calls the OpenNews MCP for the latest headlines per category (`stocks`, `crypto`, `macro`, `regulation`, `tech`)
2. Calls the OpenTwitter MCP for social momentum on the same topics
3. Merges them into a JSON feed
4. Serves it at `/api/discover.json`

Then on the page, replace the static `<article class="web-news-card">` blocks with a small fetch + template render at the bottom of `script.js`:

```js
fetch("/api/discover.json")
  .then((r) => r.json())
  .then((items) => renderCards(items));
```

### Path B — Build-time generation

Run the MCPs in a scheduled script (cron / GitHub Action), write the result to `data/discover.json` in the repo, and have the page fetch that static JSON. Cheapest to host on GitHub Pages.

## News categories (tabs)

The top filter bar on the Discover page supports:

- 全部 (All)
- 科技 (Tech)
- 股票市场 (Stocks)
- Crypto
- 监管 (Regulation)
- 宏观 (Macro)

Categories are driven by each item's `category` field in the `POOL` array inside `script.js`. Items can also declare an `altCategory` to surface under two tabs (e.g. NVDA shows up under both 科技 and 股票市场).

## Refresh, time window, and trading signals

Inside `script.js → POOL` each card item carries fields that mirror what OpenNews + OpenTwitter + OpenSkills produce:

| Field | Meaning |
| --- | --- |
| `category`, `altCategory` | Which tabs it surfaces under |
| `headline`, `summary` | Card body |
| `sources[]` | `{ name, url, type: 'twitter' \| 'news' }` — each becomes a clickable pill linking to the original tweet / outlet |
| `minutesAgo` | Drives the "X 分钟前" timestamp |
| `impact` | OpenNews AI impact score 0–100 (shown as "影响 87") |
| `signal` | `long` / `short` / `neutral` — colored signal badge |
| `hot` | Marks the card as a 🔥 hot featured story |
| `ticker` | Optional, e.g. `HYPE` / `BTC` / `ETH` / `SOL` / `NVDA` |
| `tradeUrl` | Where the gold "交易 {TICKER}" pill button opens (Hyperliquid for crypto, TradingView for stocks) |
| `tradeLabel` | Override label on the trade button (defaults to `交易 {ticker}`) |
| `tags[]` | Extra context badges shown next to source pills |

### Refresh behavior

- **Auto-refresh** runs every **5 minutes** (`setInterval(refresh, 5 * 60 * 1000)` in `script.js`).
- **Manual refresh** button is in the feed controls bar; the icon spins for ~700ms while refreshing.
- On every refresh, each card's `minutesAgo` shifts 1–4 minutes closer to "now", and one item from the pool is occasionally re-injected as a near-zero-minute "live" item, so a user refreshing inside a 24 h window keeps seeing recent content.
- "最后更新" label updates every 30 s, showing `刚刚更新` immediately after a refresh and `N 分钟前更新` as time passes.

### Time window filter

Top of the feed has 1H / 4H / 12H / 24H pills (default 4H). Items with `minutesAgo` greater than the window are hidden, so users can zoom from "what happened in the last hour" to "what happened in the last 24 hours."

### Top Opportunities band

Above the regular feed, a luxurious gold-bordered panel shows the **top 3 tradeable items** scored by `impact × signal weight` (long > short > neutral). Each top-opp card is compact and shows its `交易 {TICKER}` button prominently — e.g. when Hyperliquid HYPE is hot, the card is featured here with a button linking to `https://app.hyperliquid.xyz/trade/HYPE`.

## Wiring real 6551 data behind this

## Asset paths to keep in sync

If you fork or rename assets, update these references:

- `index.html`, `mydex-redesign.html`, `app.html` → `./assets/meowdex-mark.svg`
- `index.html`, `mydex-redesign.html`, `app.html` → `./assets/meowdex-orbit-cat.svg`
- `styles.css` → `./assets/meowdex-cursor.svg`

## Design system summary

- Palette: deep near-black canvas, warm ember (`#ff7a1c`) → gold (`#ffb045`) → cream (`#fff2d6`) accents, soft cyan secondary
- Type: gradient cream-to-ember headlines, tight letter-spacing on H1/H2, 0.2em+ tracking on eyebrows / step labels
- Cards: 16–20px radii, hairline warm bevel border-image, glass blur, hover lift + warm glow
- Buttons: pill primary (molten gold + dark inner glow + shine sweep on hover), pill secondary (glass)
- Motion: cubic-bezier(0.22, 1, 0.36, 1) eases on hover for a luxury feel
