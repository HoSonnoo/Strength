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

## iPhone lock-screen timer (2.5)
An installed web app cannot create an ActivityKit Live Activity. To use the iPhone Clock timer, create a Shortcuts shortcut named `Strength Timer`: Get Numbers from Shortcut Input, then Start Timer with that number in seconds. Use the in-app setup/test and Timer iPhone button while a rest countdown is active. The app passes only remaining seconds through the documented Shortcuts URL scheme, after saving local data. Clock timers are independent: the PWA cannot verify the start, stop them or update their duration. This feature requires user setup and a tap, and physical-device testing. No workout data is sent to a server.

## Local set import (2.7)
The chest workout offers **Importa serie multipower**. Paste semicolon-delimited triples (total plate kg, actual reps, RIR) for the first one to four working sets, followed by the proposed total kg for remaining sets. Confirm the preview before applying. Existing conflicting results require confirmation; measured rests are not fabricated, unrelated exercises and history are untouched. Workout results stay on the device, not in the repository.

## Main Smith bench import (2.8)
The chest workout offers **Importa panca al multipower** for two warmups and two working sets. Paste total plate kilograms and actual reps for both warmups, then total kilograms, reps and RIR for both working sets, then the planned total kilograms for the remaining sets, semicolon-separated. The import is applied locally to today's session after confirmation, with a separate exercise name from free bench press. No personal results or measured recovery times are invented or shipped in the source.

## Adaptive load recommendations (2.13)
Every pending set shows an editable weight recommendation and previous-session reference when available. Working-set recommendations compare the exact exercise name/variant, matching set ordinal, reps and RIR; two comparable successful sessions plus spare RIR allow one small available increment. Missed targets or insufficient reserve reduce the proposal; today's completed sets constrain it. Warm-ups use planned or comparable prior warm-up loads. Suggestions are local heuristics, not measured strength or guaranteed predictions, and never mark a set complete. The user can set the available load increment per exercise and apply just the suggested weight. No personal training data is committed.

## 2.14
The first working set uses historical recommendations; subsequent working sets prioritize the most recent completed working set in the current exercise. Historical results remain visible for comparison. An increase is optional and limited to one available increment when reps and reserve allow it.
