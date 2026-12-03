# QuestHub

**Everything your Meta Quest needs.** A free, account-free toolkit and dashboard for Meta Quest owners, built with React, TypeScript, Tailwind CSS and Lucide icons.

## Features

| Tool | What it does |
| --- | --- |
| **Overview** | Welcome dashboard, quick access, headset overview, favourites and recently used tools |
| **Headset** | Manual headset profile (model, battery, storage, version, Wi-Fi) and official spec comparison for Quest 2, 3, 3S and Pro |
| **Quest Optimizer** | Live browser performance info (refresh-rate measurement, CPU, memory, WebXR), explainers and a tailored recommendation checklist |
| **Storage Manager** | Usage breakdown (chart + table), "will it fit" calculator, app storage organiser and recommendations |
| **Battery Monitor** | Battery log with history chart, runtime estimator (rated and measured drain), charging info and care tips |
| **VR Mirror** | Setup guides for casting to phone, TV, browser, PC (Link) and scrcpy, plus troubleshooting |
| **Guardian Planner** | Interactive 2D boundary editor with furniture, snapping, undo, area/clear-space analysis, multiple layouts and SVG export |
| **Screenshot Manager** | Upload, preview, categorise, sort, download and delete captures (stored in IndexedDB); auto-reads Quest file names |
| **Wi-Fi Analyzer** | Real download/upload/ping/jitter test via Cloudflare’s speed-test servers, VR quality grade, history and a troubleshooting guide |
| **Update Tracker** | Record the latest version from Meta’s official notes, compare with your headset, log your update history, reference timeline |
| **App & Game Sideloader** | Embeds [LoadQuestThings](https://loadquestthings.vercel.app) for installing APKs, with full-screen mode, reload and an open-in-new-tab fallback |
| **App Library** | Catalogue apps with custom categories, search/filter/sort, favourites and custom lists |
| **Settings** | Theme (Void / Midnight / Light), accent colour, preferred headset, units, time format, reduced motion, backup export/import, clear data |

Also: global search / command palette (`Ctrl/⌘ K` or `/`), toast notifications, loading skeletons, empty states, error boundary, persisted preferences, collapsible sidebar and a mobile hamburger menu.

## Honesty by design

A website can’t read or change a headset’s settings, so QuestHub never pretends to. Headset data is entered by you, except when QuestHub is opened in **Meta Quest Browser**: then the model (from the user agent) and battery level (Battery Status API) are read live and labelled as such. The data layer (`src/services/device.ts`, `src/data/updates.ts`) defines `HeadsetDataSource` and `UpdateFeed` interfaces so future integrations can plug in.

## Privacy

Everything is stored locally (localStorage + IndexedDB). There are no accounts and no analytics. QuestHub only contacts other sites for the optional speed test (`speed.cloudflare.com`) and the Sideloader page, which embeds the third-party LoadQuestThings site.

## Development

```bash
npm install
npm run dev       # start dev server
npm run build     # type-check and build to dist/
npm run preview   # serve the production build
```

The app uses client-side routing; `public/_redirects` (Netlify) and `vercel.json` (Vercel) rewrite all paths to `index.html`.

## Project structure

```
src/
  components/   layout (sidebar, topbar, mobile nav, command palette), ui primitives, charts, headset & library widgets
  data/         headset specs, tool registry, nav, guides, update timeline
  hooks/        preferences, favourites/recents, live device data
  lib/          persisted store, geometry, formatting, IndexedDB media store
  pages/        one lazily-loaded page per tool
  services/     device detection and speed test (future API integrations go here)
```

QuestHub is an independent project and is not affiliated with Meta Platforms, Inc. Meta, Meta Quest and Meta Horizon are trademarks of Meta Platforms, Inc.
