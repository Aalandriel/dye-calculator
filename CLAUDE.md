# Dye calculator

A calculator and dye log for hand-dyeing yarn, used by its owner at the dye pot. The web app comes first; a native Android app follows once she is happy with it:

- **Web app** (repository root): plain HTML, CSS and JavaScript with PouchDB, no build step. For desktop, phone and tablet, served by GitHub Pages from `main`. All work happens here for now.
- **Android app** (`android/`): Kotlin and Jetpack Compose. Parked on the branch `claude/project-thread-hukh4h` and not part of `main`. Don't extend it until she says so.

## Read first

- `docs/NEXT.md`: where things stand and what to do next.
- `docs/PRODUCT.md`: who it is for. `docs/DESIGN.md`: structure and look, and ideas already rejected. Read both before changing a screen.
- `docs/SPEC.md`: the numbered rules that code comments refer to.
- `docs/DECISIONS.md`: what the owner decided, and the document format.

## Rules

- This repository is public. Never commit prices, the owner's skein counts, exported data, names of people, passwords or signing keys. Private files go in `private/`, which git ignores: read them there, and don't quote them in commits or pull requests.
- Work on a branch and open a pull request. Never push to `main`: it is the live web app. The owner merges.
- The owner reads and edits this code. Prefer plain, short code over clever code, and few dependencies.
- The parked Android app has its own copy of the dye maths, `android/core/.../Engine.kt`. When `js/engine.js` changes, note it under "Android, when it resumes" in `docs/NEXT.md`, so the copy can catch up.
- Data is hers: never change the document format in a way that loses or strands existing records. Export must keep working.
- When something here or in `docs/` stops being true, correct it in the same pull request.

## Commands

Web app, from the root: `python -m http.server`, then open `http://localhost:8000`. Opening `index.html` as a file doesn't work. Without Python, Android Studio's Java has a server too, in PowerShell: `& "C:\Program Files\Android\Android Studio\jbr\bin\jwebserver.exe" -d (Get-Location).Path -p 8000`. Check a change at phone width (390 px) and desktop width.

To see it on a virtual device from Android Studio, or a phone on USB: run `adb reverse tcp:8000 tcp:8000` with the server on, then open `http://localhost:8000` in Chrome on the device. `adb` is in `platform-tools` in the Android SDK folder. Records made there stay in that browser.

Android (parked, only on its own branch), from `android/` (`gradlew.bat` on Windows, `./gradlew` elsewhere):

- `gradlew.bat :core:test :app:testDebugUnitTest`: all tests. The app tests save pictures of the screens in `app/build/screenshots`; look at them after changing a screen.
- `gradlew.bat :app:installDebug`: install "Dye (test)" on a phone connected over USB.
- `node tools/make-parity-fixture.js`: regenerate the comparison after changing `js/engine.js` or `data/ref.json`. Commit the result.

Gradle needs JDK 21 or newer (25 works) and the Android SDK. Android Studio brings both: point `JAVA_HOME` at its `jbr` folder and `ANDROID_HOME` at its SDK folder. A fresh cloud environment needs `dl.google.com` allowed and the SDK installed with `sdkmanager`; `app/build.gradle.kts` says which platform.

On that branch, GitHub runs the same tests on every pull request that touches the Android app, the engine or the reference data (`.github/workflows/android.yml`).
