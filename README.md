# Musify — Advanced Web Music Player

A browser-based music player with playlists, search, genre filtering, and a real-time audio-reactive visualizer. Built with plain HTML, CSS, and JavaScript — no frameworks, no build step.

## Features

- **Playlist** — a curated library of original instrumental tracks across six genres
- **Search** — filter by song title or artist as you type
- **Categorize** — filter the library by genre chip (Lo-Fi, Synthwave, Chill, Ambient, Upbeat, Acoustic)
- **Full transport controls** — play, pause, skip forward/back, shuffle, and repeat (off / all / one)
- **Volume control** — slider with mute toggle, persists your last volume before muting
- **Live audio visualizer** — a circular frequency-reactive visualizer built on the Web Audio API's `AnalyserNode`, synced to whatever is actually playing
- **Spinning vinyl art** — album art spins while a track plays and stops when paused
- **Liked songs** — heart any track; likes persist in `localStorage`
- **Seekable progress bar** — drag to scrub to any point in the track
- **Keyboard shortcuts** — `Space` play/pause, `←`/`→` seek 5s, `↑`/`↓` volume
- **Media Session API** — play/pause and skip work from your OS media keys / lock screen, with track metadata shown
- **Fully responsive** — collapses to a mobile layout with a slide-in library drawer and a persistent mini-player bar

## About the music

All 8 tracks are original instrumental compositions, synthesized programmatically (layered oscillators, real drum synthesis, reverb, sidechain compression) rather than sourced from any existing recording — so there are no licensing concerns using or sharing this project.

## Getting Started

```bash
# Serve locally (required for audio/AudioContext to work reliably)
python3 -m http.server 8000
# then visit http://localhost:8000/
```

## Tech

- HTML5, CSS3 (custom properties, backdrop-filter glassmorphism), vanilla JavaScript (ES6+)
- Web Audio API (`AudioContext`, `AnalyserNode`) for the live visualizer
- Media Session API for OS-level media control integration
- Fonts: Sora (display) and Manrope (body) via Google Fonts

## Project Structure

```
├── index.html
├── css/style.css
├── js/
│   ├── app.js          # playback, playlist, search/filter, UI state
│   └── visualizer.js    # Web Audio API visualizer
├── data/tracks.js       # track metadata
└── assets/
    ├── audio/           # mp3 tracks
    ├── covers/          # generated SVG album art
    └── favicon.svg
```
