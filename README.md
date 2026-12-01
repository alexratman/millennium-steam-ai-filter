# AI Generated Content Filter for Steam (Millennium Addon)

Native Steam Client addon for [Millennium](https://github.com/SteamClientHomebrew/Millennium) that detects, labels, highlights, or hides Steam games disclosing AI-generated content across the Steam Store WebKit views.

## Features
- **3 Display Modes:** Show AI Label (`[AI: Art]`, `[AI: Audio]`, `[AI: Code]`), Highlight AI Content (red/blue/purple outlines + capsule tinting), or Hide AI Content.
- **8-Category Disclosure Classifier:** Art, Audio/Music, Live Runtime Generation, Story/Narrative, Translation/Localization, Code/Dev Tools, Concept Art/Prototyping, and Marketing.
- **Native Steam Settings Panel:** Configure filter mode, category exemptions, cache purge, and scan statistics under **Steam -> Settings -> Millennium -> Plugins** (or the Millennium sidebar).
- **In-Page Steam Search Sidebar:** Injects the **Narrow by AI Usage** filter block directly into `#additional_search_options`.
- **Fast Batched Lookups:** Queries up to 100 AppIDs per request via `IStoreBrowseService/GetItems/v1/` with early-abort HTML streaming fallback.

## Prerequisites
- **[Millennium](https://github.com/SteamClientHomebrew/Millennium)**
- **[Node.js](https://nodejs.org/) >= 18 + npm/pnpm** (only required when building from source)

## Installation

1. Download the release zip from [GitHub Releases](https://github.com/alexratman/millennium-steam-ai-filter/releases) and extract `steam-ai-disclosure-filter/`, **or** build `./dist/steam-ai-disclosure-filter/` locally (`dist/` is not tracked in Git):

```bash
npm install
npm run build
```

2. Open the Millennium plugins folder (`MILLENNIUM__PLUGINS_PATH`):
   - **Via Steam UI (any OS):** Open **Steam -> Settings -> Millennium -> Plugins** and click **Browse local files**.
   - **Windows (default):** `C:\Program Files (x86)\Steam\millennium\plugins\` (or `<SteamInstallPath>\millennium\plugins\`; do not use legacy `\plugins\` or `\ext\plugins\`).
   - **Linux:** `~/.local/share/millennium/plugins/` (or `$XDG_DATA_HOME/millennium/plugins/`).
   - **macOS:** `~/Library/Application Support/Millennium/plugins/`.
3. Copy the entire `steam-ai-disclosure-filter/` folder into that `plugins` folder.
4. Restart Steam, then toggle **AI Generated Content Filter for Steam** on under **Steam -> Settings -> Millennium -> Plugins**.

## Building from Source
```bash
npm install
npm run build   # outputs .millennium/Dist/ and ./dist/steam-ai-disclosure-filter/
```

## Updating & Uninstalling
- **Update:** Replace the `steam-ai-disclosure-filter/` folder in your Millennium `plugins` directory and restart Steam.
- **Uninstall:** Choose **Uninstall** from the plugin menu in **Millennium -> Plugins**, or delete the `steam-ai-disclosure-filter/` folder from `plugins` and restart Steam.

## Troubleshooting
- **Plugin does not appear in Millennium -> Plugins:**
  - Confirm the folder is in `<SteamInstallPath>\millennium\plugins\steam-ai-disclosure-filter\` on Windows rather than `\plugins\` or `\ext\plugins\`.
  - Confirm `plugin.json` and `.millennium/Dist/` sit inside `steam-ai-disclosure-filter/` (not nested inside an extra subfolder).
