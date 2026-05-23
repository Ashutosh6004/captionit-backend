# Caption It

A simple photo-caption generator for mobile and browser use.

## What this does

Upload a photo, choose a vibe, and get caption suggestions written like a real person — not a generic AI caption. It works as:

- a browser-based web app in `public/`
- an Android WebView wrapper in `android-apk/`
- a backend API in `src/` that calls OpenAI to generate captions

## Quick start

1. Install dependencies:

```bash
npm install
```

2. Copy the example environment file:

```bash
cp .env.example .env
```

3. Open `.env` and set your OpenAI API key:

```bash
OPENAI_API_KEY=your_openai_key_here
```

4. Start the backend:

```bash
npm run dev
```

5. Open the app in your browser:

```text
http://localhost:3000
```

## Use it with a friend

If your friend wants to try the app, the easiest path is:

1. Start the backend on your machine with the `.env` file configured.
2. Open `http://localhost:3000` on your own browser.
3. Upload a photo, choose a mood, and press **Generate captions**.

For a friend on another device, use the URL printed by the server under `Phone on same Wi-Fi:`.

## Configuration

Your `.env` should include:

```bash
OPENAI_API_KEY=your_openai_key_here
PORT=3000
HOST=0.0.0.0
MODEL_ID=gpt-4o-mini
```

- `OPENAI_API_KEY` is required.
- `HOST=0.0.0.0` lets other devices on the same network connect.
- `MODEL_ID=gpt-4o-mini` is a good default for speed and cost.

## Android emulator

If you want to use the Android wrapper or emulator:

- Start the backend with port `3001`:

```bash
HOST=0.0.0.0 PORT=3001 npm run dev
```

- In the Android app or emulator, use this backend address:

```text
http://10.0.2.2:3001
```

If you changed the port, replace `3001` with your chosen port.

## Physical Android phone (USB)

For a connected phone in Android Studio, use USB reverse tunneling:

1. Connect your phone via USB.
2. Start the backend with:

```bash
HOST=0.0.0.0 PORT=3001 npm run dev
```

3. Run this once from the repo root:

```bash
~/Library/Android/sdk/platform-tools/adb reverse tcp:3001 tcp:3001
```

4. Open the Android app in Android Studio and press `Run`.

5. If the app says `API offline`, tap the status pill and enter:

```text
http://localhost:3001
```

## Android app wrapper

The native Android wrapper is in `android-apk/`. It loads the `public/` app inside a WebView.

- Open `android-apk` in Android Studio.
- Run the backend with `PORT=3001`.
- Press `Run` in Android Studio.
- If the app says `API offline`, tap the status pill and enter `http://localhost:3001`.

## How to use the app

1. Upload or take a photo.
2. Choose **Everyday** or **Occasion** mode.
3. Add a mood, occasion, or relationship.
4. Press **Generate captions**.
5. Copy any caption or regenerate a specific one.

## Troubleshooting

- If the app says **API offline**, click the status pill and enter the backend URL.
- For Android emulator, use `http://10.0.2.2:3001`.
- For a USB-connected phone in Android Studio, use `http://localhost:3001` after `adb reverse tcp:3001 tcp:3001`.
- For a physical phone on the same Wi-Fi, use the printed LAN URL.
- If an image upload fails, try a smaller JPG or PNG file.
- If the server is not running, the app cannot generate captions.

## Friend-friendly tips

- Treat this like a demo: “Upload a photo, pick a vibe, then copy the caption.”
- The app remembers your name and backend URL in the browser.
- Use the backend URL printed by the server if your friend is testing on another device.
