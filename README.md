# AI Content Filter for Steam (Millennium Plugin)

A native Steam desktop client plugin for [Millennium](https://steambrew.app/) that brings Steam's generative AI disclosures to the front of the Store. Instead of finding out at the bottom of a product page, you can label, highlight, or hide disclosing games directly in search results, charts, category hubs, wishlists, and store pages.

*(Looking for the browser extension? See [AI-Content-Hider-for-Steam](https://github.com/alexratman/AI-Content-Hider-for-Steam).)*

## Features

- Works across Steam Store WebKit views: homepage carousels, search results, specials, discovery queues, Steam Charts, wishlists, and product pages.
- Offers three display modes:
  - **Text Only**: Adds compact category tags like `[AI: Art]` or `[AI: Story]` without altering store colors.
  - **Highlight**: Outlines flagged capsules and tints thumbnails in red (released AI), blue (tolerated categories), or purple (Early Access and upcoming titles).
  - **Hide Games**: Removes flagged titles from store feeds (falling back to Highlight on your personal wishlist).
- Classifies developer disclosures into eight categories (in-game art, audio/voice, narrative text, code, marketing, live runtime generation, translation, and concept art) with clause-level negation handling so disclaimers like "no AI used in final assets" are not false-flagged.
- Integrates natively with Steam: configure modes, category exemptions, cache purges, and scan stats under **Steam -> Settings -> Millennium -> Plugins**, or switch modes on the fly from the **Narrow by AI Usage** sidebar panel on Steam Search.
- Queries Steam's `IStoreBrowseService` batch API in groups of up to 100 AppIDs and caches results locally in WebKit storage for seven days, falling back to early-abort HTML streaming only when metadata is missing.

## Installation

### From GitHub Releases

1. Install [Millennium](https://github.com/SteamClientHomebrew/Millennium) for Steam.
2. Download the latest `steam-ai-disclosure-filter-v*.zip` archive from the [Releases](https://github.com/alexratman/millennium-steam-ai-filter/releases) page.
3. Open your Millennium plugins directory:
   - **Via Steam UI:** Open **Steam -> Settings -> Millennium -> Plugins** and click **Browse local files**.
   - **Windows (default):** `C:\Program Files (x86)\Steam\millennium\plugins\`
   - **Linux:** `~/.local/share/millennium/plugins/` (or `$XDG_DATA_HOME/millennium/plugins/`)
   - **macOS:** `~/Library/Application Support/Millennium/plugins/`
4. Extract the `steam-ai-disclosure-filter/` folder directly into that `plugins` directory (so `plugin.json` sits at `plugins/steam-ai-disclosure-filter/plugin.json`).
5. Restart Steam, then enable **AI Generated Content Filter for Steam** under **Steam -> Settings -> Millennium -> Plugins**.

### Building from Source

Requires Node.js >= 18 and npm or pnpm:

```bash
git clone https://github.com/alexratman/millennium-steam-ai-filter.git
cd millennium-steam-ai-filter
npm install
npm run build
```

This compiles `.millennium/Dist/index.js` and `.millennium/Dist/webkit.js` and outputs a self-contained plugin folder at `dist/steam-ai-disclosure-filter/`, ready to copy into your Millennium `plugins` directory.

## Updating & Uninstalling

- **Update:** Replace the `steam-ai-disclosure-filter/` folder in your Millennium `plugins` directory with the newer release and restart Steam.
- **Uninstall:** Remove the plugin from **Steam -> Settings -> Millennium -> Plugins**, or delete `steam-ai-disclosure-filter/` from your `plugins` folder and restart Steam.

## Troubleshooting

- If the plugin does not appear in **Millennium -> Plugins**, check that `plugin.json` and `.millennium/Dist/` are directly inside `<plugins>/steam-ai-disclosure-filter/` rather than nested inside an extra extracted folder.
- On Windows, ensure it is placed under `<SteamInstallPath>\millennium\plugins\`, not legacy `\plugins\` or `\ext\plugins\`.

## License

Licensed under the [Apache-2.0](./LICENSE) license.
