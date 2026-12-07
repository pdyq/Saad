# Saad

<img src="icons/Saad.svg" width="128" height="128" alt="Saad logo">

Prayer times for KaiOS 3.1, with a native QVGA interface, offline schedule cache, automatic prayer alarms, and optional adhan playback.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/prayer-times.png" width="240" alt="Prayer times for Makkah" /><br /><sub>Prayer times</sub></td>
    <td align="center"><img src="docs/screenshots/options.png" width="240" alt="Options with Makkah location" /><br /><sub>Options</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/accent-color.png" width="240" alt="Accent color picker" /><br /><sub>Accent color</sub></td>
    <td align="center"><img src="docs/screenshots/prayer-alert.png" width="240" alt="Prayer alert" /><br /><sub>Prayer alert</sub></td>
  </tr>
</table>

> **Ethical disclosure:** Saad is completely vibe-coded with AI assistance. Review the source, behavior, and third-party licensing before relying on it for production or religious use.

## Features

- Daily Fajr, Sunrise, Dhuhr, Asr, Maghrib, and Isha times for a saved location.
- Gregorian and Hijri date display, with previous/next-day browsing.
- Current, ending, and next prayer highlights, refreshed while the app is open.
- Calculation method and Asr timing (Standard or Hanafi) selection.
- Light and dark themes with nine accent colors: red, orange, yellow, green, aqua, blue, purple, pink, and monochrome. Theme changes preview immediately; Accent color opens a swatch picker, and Save persists both.
- Automatic next-prayer alarm scheduling through the KaiOS alarm manager.
- Optional 30-second adhan playback on the prayer alert page.
- Prayer notification and adhan audio toggles.
- Two-month schedule cache in `localStorage` and IndexedDB so alarms survive restarts.
- Service-worker recovery for `alarm`, `boot`, and `timechange` system messages.

## Structure

- `css/` — component styles: shell, chrome, prayer list, settings, alarm.
- `js/` — classic IIFE modules with a central app orchestrator and focused controllers.
- `assets/` — bundled adhan recording.
- `icons/` — generated KaiOS launcher assets.
- `scripts/` — flat-2D icon generator and design notes.
- `sw.js` — service worker at the root so its scope covers the app.
- `vendor/kaios-ui/` — pinned `pdyq-kaios-ui` v1.1.0 submodule.

The JavaScript modules are loaded in dependency order by the two HTML entry points:

- `js/storage.js` — settings and schedule persistence, IndexedDB mirror.
- `js/theme.js` — light/dark theme and accent persistence and preview, applied before app boot.
- `js/time-utils.js` — date keys, target dates, time parsing, Hijri formatting.
- `js/prayer-state.js` — prayer ordering and current/ending/next state.
- `js/prayer-api.js` — AlAdhan monthly fetch and cache refresh.
- `js/service-worker.js` — registration and system-message subscriptions.
- `js/alarm-scheduler.js` — next-alarm scheduling and test alarms.
- `js/softkeys.js` — softkey bar state.
- `js/dialog-controller.js` — modal dialog state and keys.
- `js/prayer-view.js` — prayer-list rendering and live highlight refresh.
- `js/settings-controller.js` — settings navigation, focus, accent picker, save, and cancel.
- `js/app.js` — app orchestration, screen switching, and main-screen keys.
- `js/alarm.js` — prayer alert page controller.

## Controls

| Screen | Controls |
| --- | --- |
| Prayer times | Left/Right previous/next day, Left `Today` when browsing, Center `Reload`, Right `Options` |
| Options | Up/Down move, Center `Select`/`Done`, Left `Back` after setup, Right `Save` |
| Accent color picker | Up/Down move between swatches, Center `Select`, Left `Back` |
| Prayer alert | Center `OK` or Back dismisses the alert and stops audio |

## Network and offline behavior

- Prayer times are fetched from the [AlAdhan API](https://aladhan.com/prayer-times-api) by address, calculation method, and Asr school.
- The app caches the current and next month in `localStorage` and mirrors the schedule to IndexedDB.
- Alarms for the next seven days can be scheduled from cached times without a network request.
- The service worker does not cache app files; normal browser HTTP caching applies.
- The bundled `assets/adhan.mp3` plays locally and does not require the network.

This project is not affiliated with KaiOS Technologies or AlAdhan.

## Design assets

Launcher icons are generated from the supplied vector master at `icons/Saad.svg` — a 1024×1024 canvas with a transparent background, flat 2D shapes, and solid fills:

```sh
python3 scripts/generate_icons.py
```

The generator rasterises the SVG at 1024×1024 into `icons/icon-1024.png`, then downsamples that master with Pillow LANCZOS to the launcher sizes the app ships:

- `icons/icon-56.png` — 56×56 KaiOS baseline icon (bundled)
- `icons/icon-112.png` — 112×112 KaiOS large icon (bundled)
- `icons/icon-1024.png` — 1024×1024 PNG master for documentation and store art (not bundled)

## Development

The UI kit is a git submodule pinned to `pdyq-kaios-ui` v1.1.0. Clone with submodules:

```sh
git clone --recurse-submodules https://github.com/pdyq/Saad.git Saad
cd Saad
python3 -m http.server 8000
```

Open `http://localhost:8000/index.html` at a 240×320 viewport. The app runs directly from the repository; no build step is required.

Packaging and signing scripts are kept outside version control. The release ZIP is the supported package.

## Credits and license

- UI kit: [`pdyq-kaios-ui`](https://github.com/pdyq/pdyq-kaios-ui) (MIT), pinned at v1.1.0.
- Prayer times: [AlAdhan API](https://aladhan.com/prayer-times-api).
- Adhan audio: bundled `assets/adhan.mp3`; its source and redistribution terms are not declared in this repository.
- See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for third-party terms.
- App source: [`LICENSE`](LICENSE) (MIT).
