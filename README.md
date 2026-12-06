# KaiSalah

Prayer times for KaiOS 3.1, with a native QVGA interface, offline schedule cache, automatic prayer alarms, and optional adhan playback.

> **Ethical disclosure:** KaiSalah is completely vibe-coded with AI assistance. Review the source, behavior, and third-party licensing before relying on it for production or religious use.

## Features

- Daily Fajr, Sunrise, Dhuhr, Asr, Maghrib, and Isha times for a saved location.
- Gregorian and Hijri date display, with previous/next-day browsing.
- Current, ending, and next prayer highlights, refreshed while the app is open.
- Calculation method and Asr timing (Standard or Hanafi) selection.
- Automatic next-prayer alarm scheduling through the KaiOS alarm manager.
- Optional 30-second adhan playback on the prayer alert page.
- Prayer notification and adhan audio toggles.
- Two-month schedule cache in `localStorage` and IndexedDB so alarms survive restarts.
- Service-worker recovery for `alarm`, `boot`, and `timechange` system messages.

## Controls

| Screen | Controls |
| --- | --- |
| Prayer times | Left/Right previous/next day, Left `Today` when browsing, Center `Reload`, Right `Settings` |
| Settings | Up/Down move, Center `Select`/`Done`, Left `Back` after setup, Right `Save` |
| Prayer alert | Center `OK` or Back dismisses the alert and stops audio |

## Network and offline behavior

- Prayer times are fetched from the [AlAdhan API](https://aladhan.com/prayer-times-api) by address, calculation method, and Asr school.
- The app caches the current and next month in `localStorage` and mirrors the schedule to IndexedDB.
- Alarms for the next seven days can be scheduled from cached times without a network request.
- The service worker does not cache app files; normal browser HTTP caching applies.
- The bundled `adhan.mp3` plays locally and does not require the network.

This project is not affiliated with KaiOS Technologies or AlAdhan.

## Development

The UI kit is a git submodule pinned to `pdyq-kaios-ui` v1.1.0. Clone with submodules:

```sh
git clone --recurse-submodules https://github.com/pdyq/KaiSalah.git
cd KaiSalah
python3 -m http.server 8000
```

Open `http://localhost:8000/index.html` at a 240×320 viewport. The app is plain HTML, CSS, and JavaScript with no framework or build step.

To produce a ZIP with app files at the archive root:

```sh
python3 build.py
```

The archive is written outside the repository (by default `../kaisalah.zip`). Keep generated ZIPs and signing material out of version control.

## Credits and license

- UI kit: [`pdyq-kaios-ui`](https://github.com/pdyq/pdyq-kaios-ui) (MIT), pinned at v1.1.0.
- Prayer times: [AlAdhan API](https://aladhan.com/prayer-times-api).
- Adhan audio: bundled `adhan.mp3`; its source and redistribution terms are not declared in this repository.
- See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for third-party terms.
- App source: [`LICENSE`](LICENSE) (MIT).
