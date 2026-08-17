<div align="center">

# SimpleQR

**A clean, private and client-side QR code generator.**

<a href="https://yooli27.github.io/SimpleQR/">
  <img src="assets/deployment-qr.png" alt="Open SimpleQR" width="220">
</a>

<sub>Scan or click the QR code above to open the live deployment.</sub>

</div>

---

## About

SimpleQR is a lightweight QR code generator that runs directly in your browser. There is no backend and the text or URL you enter is not sent to a QR-generation service.

## Features

- Generate QR codes from text or URLs
- L / M / Q / H error correction
- Configurable QR version, mask and quiet zone
- Custom foreground and background colors
- Copy the generated QR code as PNG
- Download as PNG or SVG
- Clickable URL QR preview
- Browser-side QR verification when `BarcodeDetector` is available
- No backend and no QR-generation API

## Run locally

No installation or build step is required.

1. Download or clone the repository.
2. Open `index.html` in your browser.

For the best clipboard support, serve the folder locally:

```bash
python3 -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

## Third-party software

SimpleQR loads a third-party QR encoding library at runtime. See [`THIRD_PARTY.md`](THIRD_PARTY.md) for dependency and license information.
