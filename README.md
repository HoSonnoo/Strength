# Strength Tracker 2.0 — Purple Edition

Mobile-first, local-only workout tracker. Open index.html through a static HTTPS server or GitHub Pages. No build step or external libraries.

- Start any workout without choosing a muscle group.
- Search the catalog, add custom exercises, edit the suggested primary muscle group.
- Record actual kg, reps, RIR, recovery and warm-up/work sets.
- Automatic session groups from completed working sets; warm-ups and skipped sets are excluded from progress.
- History, repeat workouts without copying actual results, per-exercise PRs and charts, weekly frequency and volume.
- Persistent recovery timer, optional foreground sound, offline cache.
- JSON backup/import, including the previous Strength Tracker formats.
- Local storage only; no automatic ChatGPT sync. Copy the summary into a chat when desired.

## Data migration
Version 2.0 reads the previous local storage key `strength-tracker-pwa-1` and creates a new key `strength-tracker-free-v3`. The old data is left untouched. If validation fails, existing storage is not overwritten. No personal workout records are embedded in the public repository.

## Limitations
Muscle group recognition uses the exercise catalog and name rules, with manual correction; it is not an AI service. Recovery sound works only while the app is running in the foreground with browser audio support; no remote push notifications. The app does not sync across devices: export a backup before clearing site data.

The interface borrows the workflow principles of Vyro (bottom navigation, exercise search, previous-session references, persistent recovery, history and progress), with a deliberately smaller feature set and no shared backend.
