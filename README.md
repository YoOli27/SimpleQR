# QR Code Generator

<p align="center">
  <img src="assets/deployment-qr.png" alt="QR code that opens the deployed website" width="220">
</p>

A small static QR-code generator that runs in the browser.

## Features

- Text and URL QR codes
- L / M / Q / H error correction
- Configurable QR version, mask, quiet zone and colors
- PNG copy to clipboard
- PNG and SVG downloads
- Clickable URL QR preview
- Browser-side verification when `BarcodeDetector` is available
- No backend and no QR-generation API

## Run locally

Open `index.html` in your browser.

An internet connection is required when the page first loads because the QR encoding engine is loaded as a pinned browser dependency. The text or URL you enter is processed locally in your browser and is not included in that dependency request.

For best clipboard support, serve the folder locally or use GitHub Pages:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## GitHub Pages

You can publish this folder directly with GitHub Pages. No build step is required.

## Third-party software

This project loads a third-party QR encoding library at runtime. See `THIRD_PARTY.md` for the dependency and license information.
