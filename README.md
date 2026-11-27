# 🎬 StreamVault – Streaming Platform with Vidy Embed Player & SportsBite Live Sports

> Modern streaming platform for Movies, TV Shows, and Live Sports. Integrated with [Vidy](https://vidy.st/) embed player, TMDB metadata API, and [SportsBite](https://sportsbite.org/api#quickstart) Live Sports Streaming API.

## 📋 Table of Contents

- [Vidy Embed Overview](#-vidy-embed-overview)
- [Base Endpoints & Routes](#-base-endpoints--routes)
- [Player Customization & Color](#-player-customization--color)
- [Query Parameters](#-query-parameters)
- [Iframe Setup & Permissions](#-iframe-setup--permissions)
- [PostMessage Communication & Progress Tracking](#-postmessage-communication--progress-tracking)
- [Continue Watching & Exact Minute Timestamp Display](#-continue-watching--exact-minute-timestamp-display)
- [Caching & Last Watched System](#-caching--last-watched-system)
- [SportsBite Live Sports Streaming Integration](#-sportsbite-live-sports-streaming-integration)
  - [API Endpoints & Parameters](#api-endpoints--parameters)
  - [Event & Stream Data Structure](#event--stream-data-structure)
  - [Multi-Server Switching & Embed Mechanism](#multi-server-switching--embed-mechanism)
- [Metadata Architecture (TMDB Integration)](#-metadata-architecture-tmdb-integration)
- [Running the Platform Locally](#-running-the-platform-locally)
- [Progressive Web App (PWA) Architecture](#-progressive-web-app-pwa-architecture)

---

## 🌐 Vidy Embed Overview

StreamVault uses the **Vidy** streaming embed player (`https://vidy.st`). Vidy provides adaptive streaming, responsive UI, built-in season/episode navigation, and bidirectional communication with the host application via `window.postMessage`.

### Routes

| Content Type | Route Format | Description | Example |
|--------------|--------------|-------------|---------|
| **Movies** | `/movie/{tmdbId}` | Plays movie with TMDB ID | `https://vidy.st/movie/27205` |
| **TV Shows** | `/tv/{tmdbId}/{season}/{episode}` | Plays specific TV episode | `https://vidy.st/tv/1396/1/1` |
| **Anime** | `/anime/{anilistId}/{episode}` | Plays anime with AniList ID | `https://vidy.st/anime/21/1` |

*Missing season or episode values default to 1.*

---

## 🎨 Player Customization & Color

The player accent color is customized to match StreamVault's signature platform theme:
- **Default Theme Color**: `#007502` (Platform Green) passed as `007502` (6-digit hex without `#`).
- **Glow Highlight**: `#8AF58B`
- **Emerald Accent**: `#22C55E`

Buttons, volume sliders, focus rings, and progress indicators within Vidy pick up this color. Users can also select presets or enter any custom hex color in the **Settings** tab.

```html
<!-- Example with StreamVault brand color -->
<iframe
  src="https://vidy.st/movie/27205?color=007502&autoplay=true"
  width="100%"
  height="100%"
  frameborder="0"
  allowfullscreen
  allow="encrypted-media; autoplay *; fullscreen *"
></iframe>
```

---

## ⚙️ Query Parameters

| Parameter | Type | Applies To | Description | Example |
|-----------|------|------------|-------------|---------|
| `color` | 6-char hex | All | Player accent color without `#`. Buttons and sliders inherit this. | `color=007502` |
| `progress` | integer (seconds) | All | Start playback at this many seconds. Used when resuming watch progress. | `progress=640` |
| `autoplay` | boolean | All | Automatically start playback with sound once a stream is ready. | `autoplay=true` |
| `nextEpisode` | boolean | TV, Anime | Adds a Next Episode control in the top bar when another episode exists. | `nextEpisode=true` |
| `episodeSelector` | boolean | TV, Anime | Adds an Episodes control on the bottom bar that opens a fullscreen picker. | `episodeSelector=true` |
| `autoplayNextEpisode` | boolean | TV, Anime | Automatically plays the next episode when current episode ends. | `autoplayNextEpisode=true` |

---

## 🔒 Iframe Setup & Permissions

To ensure cross-origin autoplay, fullscreen, and DRM playback work across all browsers, the iframe uses:

```html
<iframe
  id="playerFrame"
  width="100%"
  height="100%"
  frameborder="0"
  allowfullscreen
  allow="encrypted-media; autoplay *; fullscreen *"
></iframe>
```

> [!IMPORTANT]
> The `*` wildcard in `autoplay *` and `fullscreen *` delegates browser media permissions regardless of redirects or CDNs serving the underlying stream.

---

## 📡 PostMessage Communication & Progress Tracking

Vidy posts live playback events to `window.parent`. StreamVault listens to these events to persist real-time watch position:

```javascript
window.addEventListener("message", (event) => {
  let payload = event.data;
  if (typeof payload === 'string') {
    try { payload = JSON.parse(payload); } catch { return; }
  }
  if (!payload || typeof payload !== 'object') return;

  // Real-time playback update
  if (payload.event === "timeupdate" || payload.event === "pause" || payload.event === "ended") {
    const currentTime = payload.currentTime; // seconds
    const duration = payload.duration;       // seconds
    savePlaybackProgress(currentTime, duration, payload.event);
  } else if (payload.type === "MEDIA_DATA" && payload.data) {
    localStorage.setItem('sv_media_data', JSON.stringify(payload.data));
  }
});
```

### Event Shapes

| Event Type | Trigger | Payload Properties |
|------------|---------|-------------------|
| `PLAYER_EVENT: timeupdate` | During playback (~every 250ms) | `{ event: "timeupdate", currentTime, duration }` |
| `PLAYER_EVENT: pause` | When user pauses | `{ event: "pause", currentTime, duration }` |
| `PLAYER_EVENT: ended` | When video completes | `{ event: "ended", currentTime, duration }` |
| `MEDIA_DATA` | Periodic (~once a second) | `{ type: "MEDIA_DATA", data: "<serialized history>" }` |

---

## ⏱️ Continue Watching & Exact Minute Timestamp Display

StreamVault accurately displays the exact minute and second you stopped watching on every card in the **Continue Watching** tray:

1. **Thumbnail Badge Overlay**:
   - A floating pill on the bottom-right of the thumbnail shows the exact position, e.g. `▶ 14:32` or `▶ 1:05:40`.
2. **Subtitle Timestamp Tag**:
   - For TV shows: `S1 E2 • Stopped at 14:32`.
   - For Movies: `Movie • Stopped at 1:05:40`.
3. **Progress Bar**:
   - Responsive horizontal bar filled with StreamVault green (`#007502`), reflecting `progress * 100%`.
4. **Resume Action Line**:
   - Descriptive resume text: `Resume at 14:32 / 53:20 (27%)`.
5. **Exact Second Resumption**:
   - Clicking any Continue Watching card immediately launches Vidy with `&progress=${Math.floor(item.startAt)}`, resuming at the exact second.

---

## 💾 Caching & Last Watched System

StreamVault maintains a multi-layer cache:

1. **Last Watched (`sv_last_watched`)**:
   - Stores the exact last title, season, episode, currentTime, duration, and timestamp.
   - Featured in the Hero section ("Recently Watched: [Title] - Resume at MM:SS") and in the Settings tab.
2. **Continue Watching History (`sv_cw`)**:
   - Stores up to 30 titles with real-time position (`item.startAt` & `item.currentTime`), total duration, and timestamp.
3. **In-Memory & Storage API Cache (`apiCache`)**:
   - TMDB requests (trending, top-rated, genres, details, credits, seasons) are cached to avoid redundant network calls and provide instantaneous tab transitions.
4. **Data Sync**:
   - Full JSON Export and Import allows transferring watch progress and settings across devices.

---

## ⚽ SportsBite Live Sports Streaming Integration

StreamVault integrates live sports match streaming, schedules, and multi-server video feeds from the **SportsBite API** ([Documentation](https://sportsbite.org/api#quickstart)).

### API Endpoints & Parameters

- **Schedule & Live Events Endpoint**:
  `GET https://sportsbite.org/api/schedule`
  - **CORS Support**: Returns `access-control-allow-origin: *`, allowing direct client-side fetching without a proxy.
  - **Query Parameters**:
    - `date`: Date in `YYYY-MM-DD` format (defaults to current UTC date).
    - `sport`: Filter by sport slug, e.g. `football`, `basketball`, `motorsports`, `american-football`, `hockey`, etc.
    - `status`: Pass `live` to retrieve only matches currently in progress.
    - `limit`: Number of events to return (default 50).

### Event & Stream Data Structure

Each event returned by SportsBite contains complete tournament, team, kickoff, and stream server data:

```json
{
  "id": "event-12345",
  "title": "Real Madrid vs Barcelona",
  "sport": "football",
  "status": "live",
  "starts_at": "2026-11-27T19:00:00Z",
  "kickoff_time": "19:00:00",
  "date": "2026-11-27",
  "tournament": {
    "name": "La Liga",
    "logo": "https://sportsbite.org/img/tournaments/laliga.png"
  },
  "teams": {
    "home": { "name": "Real Madrid", "logo": "https://.../rm.png" },
    "away": { "name": "Barcelona", "logo": "https://.../barca.png" }
  },
  "embed_url": "https://embed.sportsbite.org/selfhost/e/12345-1",
  "watch_url": "https://sportsbite.org/watch/12345",
  "streams": [
    {
      "id": "12345-1",
      "name": "Server 1",
      "embed_url": "https://embed.sportsbite.org/selfhost/e/12345-1",
      "quality": "HD",
      "language": "English"
    },
    {
      "id": "12345-2",
      "name": "Server 2",
      "embed_url": "https://embed.sportsbite.org/selfhost/e/12345-2",
      "quality": "HD",
      "language": "Spanish"
    }
  ]
}
```

### Multi-Server Switching & Embed Mechanism

- **Direct Iframe Embedding**:
  Streams are embedded directly inside StreamVault's player overlay using the stream's `embed_url`.
- **Top Bar Server Switcher**:
  When a live match is opened, StreamVault populates server buttons in the player header (`Server 1 (HD)`, `Server 2 (HD)`). Users can instantly switch feeds if a server lags or buffers.
- **Sport Category Pills**:
  The Live Sports tab features a filter bar for quick switching between `All Matches`, `Live Now 🔴`, `Football ⚽`, `Basketball 🏀`, `Motorsports 🏎️`, `Am. Football 🏈`, and `Hockey 🏒`.

---

## 🔎 Metadata Architecture (TMDB Integration)

StreamVault communicates directly with the high-reliability TMDB API (`https://api.tmdb.org/3` with fallback to `https://api.themoviedb.org/3`):

- **Search**: Multi-search `/search/multi` supporting Movies, TV Shows, and Actors/Directors.
- **Movies & Shows**: Trending `/trending/{type}/week`, Top Rated `/{type}/top_rated`, Popular `/{type}/popular`.
- **Genres**: Filtered queries via `/discover/movie` and `/discover/tv`.
- **Details & Cast**: Append-to-response queries for rich metadata, cast filmographies, and season episode stills.
- **Native TMDB IDs**: Direct 1:1 compatibility with Vidy routes (`/movie/{tmdbId}` and `/tv/{tmdbId}/{s}/{e}`).

---

## 🗂️ Project Structure

```
streaming_platform/
├── index.html        # Markup only: nav, layers (modal/search/player), mobile tab bar
├── css/styles.css    # Design tokens + all components (accent colour is a CSS variable)
├── js/app.js         # All logic: TMDB, router, views, player, sports, settings, PWA
├── sw.js             # Service worker (network-first shell, stale-while-revalidate assets)
├── manifest.json     # PWA manifest (shortcuts deep-link via #/live, #/movies, …)
└── icon*.{svg,png}
```

**Highlights of the current UI**

- Auto-rotating hero carousel (pauses on hover/focus, respects `prefers-reduced-motion`)
- Hash routing (`#/home`, `#/movies`, `#/tv`, `#/live`, `#/saved`, `#/settings`) so Back/Forward and PWA shortcuts work
- Mobile bottom tab bar, scroll-arrow rows, paginated Movies/TV grids, genre filters on every row
- Accessible dialogs (focus trap, Esc to close, focus restore), keyboard-operable cards, visible focus rings
- Live Sports: sport filters built from the day's real events, text filter, local kickoff times, 60s auto-refresh
- Settings: accent colour picker (recolours the app *and* the Vidy player), autoplay toggles, export/import
- Keyboard: `/` or `Ctrl/Cmd+K` search · `Esc` close · `Shift+←/→` previous/next episode in the player

**Configuration** lives at the top of `js/app.js` (`CONFIG`). Replace `TMDB_KEY` with your own key before deploying publicly, since it is visible to every visitor.

---

## 🚀 Running the Platform Locally

Serve `streaming_platform/` with any static HTTP server:

```bash
# Python
python -m http.server 8080 --directory streaming_platform

# Node.js
npx serve streaming_platform -p 8080
```

Open `http://localhost:8080` in your browser.


---

## 📱 Progressive Web App (PWA) Architecture

StreamVault is a first-class, installable **Progressive Web App (PWA)** that runs with native app performance across Android, iOS, Windows, macOS, and Linux:

- **Web App Manifest (`manifest.json`)**: Configured with `standalone` display mode, maskable and vector icons, `#007502` theme color, `#060d06` background color, orientation control, and quick navigation shortcuts.
- **Service Worker (`sw.js`)**: Employs a stale-while-revalidate caching strategy for the app shell (`index.html`, icons, manifest), providing near-instant launches and resilient offline capabilities while keeping live API embeds (Vidy, TMDB, SportsBite) completely real-time.
- **One-Click Native Install Prompt**:
  - Automatically captures the browser's `beforeinstallprompt` event.
  - Displays a custom, non-intrusive floating install banner with a 1-click **Install** button.
  - Clicking **Install** triggers the browser's native install sheet without requiring any external file downloads or sideloading permissions.
  - Automatically detects when already running in standalone mode (`window.matchMedia('(display-mode: standalone)')`) to hide prompts.
- **Settings View Integration**:
  - Shows real-time installation status: `Install StreamVault (PWA)` or `✓ App Installed & Active`.
  - Platform-adaptive guidance for Android, desktop Chrome/Edge, and iOS Safari.

### How to Install StreamVault:

#### 🤖 Android (Chrome / Edge / Samsung Internet):
1. Open StreamVault in your mobile browser.
2. Tap the floating **Install** button on the bottom prompt (or visit **Settings** → **Install StreamVault**).
3. Confirm in the native dialog. StreamVault is added to your home screen and app drawer as an independent, fullscreen app.

#### 🍏 iOS / iPadOS (Safari):
1. Open StreamVault in Safari.
2. Tap the **Share** button (`⎋`) in the bottom bar.
3. Scroll down and tap **Add to Home Screen** (`⊞`).
4. Tap **Add** in the top right corner.

#### 💻 Windows / macOS / Linux (Chrome / Edge / Brave):
1. Open `http://localhost:8080` (or your deployed URL).
2. Click the **Install** icon in your browser address bar (`⊕` or desktop install icon), or tap **Install StreamVault** in Settings.
3. StreamVault will launch in a dedicated desktop window without browser tabs or address bars.
