# Dye calculator

A calculator and dye log for hand-dyeing yarn, used by its owner at the dye pot. Two apps, one set of rules and data:

- **Web app** (repository root): plain HTML, CSS and JavaScript with PouchDB, no build step. The desktop version, served by GitHub Pages from `main`.
- **Android app** (`android/`): Kotlin and Jetpack Compose, for phone and tablet.

## Read first

- `docs/NEXT.md`: where things stand and what to do next.
- `docs/PRODUCT.md`: who it is for. `docs/DESIGN.md`: structure and look, and ideas already rejected. Read both before changing a screen.
- `docs/SPEC.md`: the numbered rules that code comments refer to.
- `docs/DECISIONS.md`: what the owner decided, and the document format.

## Rules

- This repository is public. Never commit prices, the owner's skein counts, exported data, names of people, passwords or signing keys. Private files go in `private/`, which git ignores: read them there, and don't quote them in commits or pull requests.
- Work on a branch and open a pull request. Never push to `main`: it is the live web app. The owner merges.
- The owner reads and edits this code. Prefer plain, short code over clever code, and few dependencies.
- The dye maths exists twice, in `js/engine.js` and `android/core/.../Engine.kt`, and must give identical answers. Change both in the same pull request, then regenerate the comparison (below).
- Data is hers: never change the document format in a way that loses or strands existing records. Export must keep working.
- When something here or in `docs/` stops being true, correct it in the same pull request.

## Commands

Web app, from the root: `python -m http.server`, then open `http://localhost:8000`. Opening `index.html` as a file doesn't work. Check a change at phone width (390 px) and desktop width.

Android, from `android/` (`gradlew.bat` on Windows, `./gradlew` elsewhere):

- `gradlew.bat :core:test :app:testDebugUnitTest`: all tests. The app tests save pictures of the screens in `app/build/screenshots`; look at them after changing a screen.
- `gradlew.bat :app:installDebug`: install "Dye (test)" on a phone connected over USB.
- `node tools/make-parity-fixture.js`: regenerate the comparison after changing `js/engine.js` or `data/ref.json`. Commit the result.

Gradle needs JDK 21 and the Android SDK. Android Studio brings both: point `JAVA_HOME` at its `jbr` folder and `ANDROID_HOME` at its SDK folder. A fresh cloud environment needs `dl.google.com` allowed and the SDK installed with `sdkmanager`; `app/build.gradle.kts` says which platform.

GitHub runs the same tests on every pull request that touches the Android app, the engine or the reference data (`.github/workflows/android.yml`).
