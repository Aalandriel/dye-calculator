# Dye calculator for Android

A native app (Kotlin and Jetpack Compose) for phone and tablet. So far it has the recipes, the cube, the colourways and their amounts at any yarn weight. Runs, Prepare, Yarn, saving and sync are not built yet.

## Try it on your phone over USB (Windows)

1. Install [Android Studio](https://developer.android.com/studio) and open it once so it downloads the Android tools.
2. In Android Studio choose **Clone Repository** and paste `https://github.com/Aalandriel/dye-calculator`. Then use **File > Open** on the `android` folder inside it, not on the folder above. The first sync downloads a lot and takes a while.
3. On the phone: Settings > About phone, tap **Build number** seven times. Then turn on **USB debugging** under Developer options (its place differs per brand).
4. Connect the USB cable and accept the question on the phone. Your phone appears in the device menu at the top of Android Studio. Press the green **Run** arrow.

This installs **Dye (test)**. It sits beside the released app and keeps its own data, so trying things out never touches your real records.

## Where to change things

| To change | Open |
| --- | --- |
| Colours and text sizes | `app/src/main/kotlin/dyecalc/app/ui/Theme.kt` |
| The recipe list, cube and search | `app/src/main/kotlin/dyecalc/app/ui/RecipesPlace.kt` |
| The page with amounts to pour | `app/src/main/kotlin/dyecalc/app/ui/Detail.kt` |
| The swatch card | `app/src/main/kotlin/dyecalc/app/ui/Bobbin.kt` |
| How numbers are rounded | `app/src/main/kotlin/dyecalc/app/Format.kt` |
| Dye maths and standard strengths | `core/src/main/kotlin/dyecalc/core/Engine.kt` |
| Dyes, recipes, colourways, yarns | `../data/ref.json`, shared with the web app |

## Check a change

`gradlew.bat :core:test :app:testDebugUnitTest` in this folder runs every test. The app tests also save pictures of the screens in `app/build/screenshots`.

The dye maths must give the same answers as the web app. After changing `../js/engine.js` or `../data/ref.json`, run `node tools/make-parity-fixture.js` and then the tests.

## Release a version

GitHub builds the installable file when you push a tag such as `android-v0.1`. Before the first release it needs a signing key, which only you should hold:

1. In Android Studio: **Build > Generate Signed App Bundle or APK > APK > Create new**. Use the same password for the key and the key store. Keep the file and password somewhere safe and never put them in this repository: Android only accepts updates signed with the same key.
2. In PowerShell, copy the key file as text: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\path\to\dye.jks")) | Set-Clipboard`
3. On GitHub, under Settings > Secrets and variables > Actions, add `DYE_KEYSTORE_BASE64` (paste), `DYE_KEYSTORE_PASSWORD` and `DYE_KEY_ALIAS`.

Raise `versionCode` and `versionName` in `app/build.gradle.kts` for every release.
