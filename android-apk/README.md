# Caption It APK

This folder contains a tiny native Android WebView wrapper for the `public/` app.

> Run this from Android Studio. If you try the shell and see a Java runtime error, use Android Studio's embedded JDK instead.

## Android Studio

1. Open Android Studio.
2. Choose `Open`.
3. Select this folder:

```text
android-apk
```

4. Let Gradle sync finish.
5. Start the backend from the repo root.

For the Android wrapper, use port `3001`:

```bash
HOST=0.0.0.0 PORT=3001 npm run dev
```

6. Connect your phone via USB.
7. Run this once from the repo root:

```bash
~/Library/Android/sdk/platform-tools/adb reverse tcp:3001 tcp:3001
```

8. Select your device in Android Studio and press `Run`.

The native wrapper opens the bundled app files in a WebView, so it looks like a mobile app and does not show a browser URL bar.

Every Android Studio build runs `syncWebAssets`, which copies the latest files from:

```text
../public
```

into the Android app assets. After changing `public/index.html`, `public/styles.css`, or `public/app.js`, press `Run` again in Android Studio.

If the phone ever shows unstyled plain HTML, run `Build > Clean Project`, then press `Run` again. That means Android Studio was still using old copied assets.

If the app shows `API offline`, tap the status pill and enter:

```text
http://localhost:3001
```

This is the address the app uses when your phone is connected by USB with `adb reverse` enabled.

The app flow is:

```text
Name prompt -> Photo + mood screen -> Caption results screen
```

The `Take photo` button uses Android camera capture through the native WebView file chooser. The photo card tap still opens the gallery/file picker.

The bundled app still calls the backend at:

```text
Emulator: http://10.0.2.2:3001
USB phone: http://localhost:3001
```

For a USB-connected real phone, run this once:

```bash
~/Library/Android/sdk/platform-tools/adb reverse tcp:3001 tcp:3001
```

Then the APK can reach the backend at `http://localhost:3001`.

For an emulator, the APK can reach the backend at `http://10.0.2.2:3001`.

If the app shows `API offline`, tap that pill and set the backend URL manually.

If Android Studio shows `INSTALL_FAILED_VERIFICATION_FAILURE`, do this once:

```bash
~/Library/Android/sdk/platform-tools/adb install -r app/build/outputs/apk/debug/app-debug.apk
```

Run that from inside the `android-apk` folder. The project now targets SDK 35, which avoids the verification failure caused by the earlier local test target.

## Local Test Signing

This project can use a local `untitled.jks` keystore for APKs you share with testers.

The local files are:

```text
untitled.jks
signing.properties
```

They are ignored by git. The current local test values are:

```text
storeFile=untitled.jks
storePassword=captionit
keyAlias=captionit
keyPassword=captionit
```

In Android Studio:

1. Open `android-apk`.
2. Go to `Build > Generate Signed App Bundle / APK`.
3. Choose `APK`.
4. Select `untitled.jks`.
5. Use alias `captionit`.
6. Build the `release` variant.

For day-to-day testing, pressing `Run` also uses this local signing config when `signing.properties` exists.

## Script Build

Build the debug APK from the repo root:

```bash
./android-apk/build-debug-apk.sh
```

Output:

```text
android-apk/build/CaptionIt-debug.apk
```

For emulator testing, keep the backend running on your Mac:

```bash
HOST=0.0.0.0 PORT=3001 npm run dev
```

The APK defaults to:

```text
http://10.0.2.2:3001
```

For a USB-connected real phone, use:

```bash
~/Library/Android/sdk/platform-tools/adb reverse tcp:3001 tcp:3001
```

Then the APK can reach the backend at:

```text
http://localhost:3001
```

If the app shows `API offline`, tap the `API offline/API online` pill and enter the backend URL manually.
