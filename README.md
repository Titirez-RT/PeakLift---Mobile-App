# PeakLift mobile

Offline workout tracker. React + Vite, packaged for Android and iPhone with Capacitor. No server, no accounts, no internet.

## Run on a PC

Needs Node.js 24 LTS.

    npm install
    npm run dev        # http://localhost:5173

`npm run build` creates the production app in `dist/`, `npm run preview` opens it on http://localhost:4173.
Each address has its own separate data.

## Build the APK

Works on Android 8 and newer. The JDK and Android SDK are in `D:\android-tools`. In PowerShell:

    npm run build
    npx cap sync android
    $env:JAVA_HOME = (Get-Item D:\android-tools\jdk\jdk-21*).FullName
    $env:GRADLE_USER_HOME = "D:\android-tools\gradle"
    cd android; .\gradlew assembleRelease

The result is `android/app/build/outputs/apk/release/app-release.apk`.
Raise `versionCode` in `android/app/build.gradle` for every new version.

Keep a private copy of `android/peaklift.jks` and `android/keystore.properties`.
Without them an installed app cannot be updated, only uninstalled, which deletes its data.

## Build for iPhone

Needs iOS 16.4 or newer on the phone and a Mac with Xcode; Apple does not allow building on Windows.
Copy this folder to the Mac without `node_modules`, `android` and `dist`, then:

    npm install
    npm run build
    npx cap sync ios
    npx cap open ios

In Xcode choose your team under *Signing & Capabilities*, connect the phone and press Run.
With a free Apple ID the app runs for 7 days and then has to be installed again, a paid developer account removes that limit.
Raise `MARKETING_VERSION` and `CURRENT_PROJECT_VERSION` in the Xcode project for every new version.
On Windows `cap sync ios` ends with a symlink error, `npx cap copy ios` works.

## Where things are

| Path | What |
|---|---|
| `src/lib/db.js` | local database (IndexedDB) |
| `src/lib/store.js` | rules for profile, exercises, workouts, body weight, backup |
| `src/lib/media.js` | photos and videos, stored in pieces |
| `src/lib/reports.js` | statistics |
| `src/lib/muscles.js` | list of muscles, `bodyShapes.js` has the drawing (MIT, see `public/LICENSE-body-drawing.txt`) |
| `src/lib/body3d.js`, `src/assets/body.bin` | the 3D body and its muscles |
| `src/lib/library/` | exercise library with instructions, one line per exercise (format in `src/lib/library.js`) |
| `src/lib/theme.js` | app colors, calculated from the two you pick |
| `src/lib/api.js` | connects the pages to the local data |
| `src/lib/native.js` | back button and share sheet |
| `src/pages`, `src/components` | screens |
