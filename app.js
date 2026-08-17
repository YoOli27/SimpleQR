(async function () {
  const bootStatus = document.querySelector("#status");
  if (bootStatus) bootStatus.textContent = "Loading QR engine…";

  let qrcodegen;

  try {
    // The encoding engine is loaded as a pinned runtime dependency.
    // Nothing entered into the form is sent with this request.
    const QRPackage = await import("https://cdn.jsdelivr.net/npm/nayuki-qr-code-generator@1.8.0/+esm");
    qrcodegen = QRPackage.default ?? QRPackage;
  } catch (error) {
    if (bootStatus) {
      bootStatus.textContent = "Could not load the QR engine. Check your internet connection and reload the page.";
      bootStatus.className = "status error";
    }
    console.error(error);
    return;
  }

const QrCode = qrcodegen.QrCode;
const QrSegment = qrcodegen.QrSegment;

const els = {
  payload: document.querySelector("#payload"),
  ecc: document.querySelector("#ecc"),
  size: document.querySelector("#size"),
  border: document.querySelector("#border"),
  boost: document.querySelector("#boost"),
  minVersion: document.querySelector("#minVersion"),
  maxVersion: document.querySelector("#maxVersion"),
  mask: document.querySelector("#mask"),
  darkColor: document.querySelector("#darkColor"),
  lightColor: document.querySelector("#lightColor"),
  canvas: document.querySelector("#qrCanvas"),
  clickTarget: document.querySelector("#qrClickTarget"),
  generateBtn: document.querySelector("#generateBtn"),
  clearBtn: document.querySelector("#clearBtn"),
  copyBtn: document.querySelector("#copyBtn"),
  downloadPngBtn: document.querySelector("#downloadPngBtn"),
  downloadSvgBtn: document.querySelector("#downloadSvgBtn"),
  testBtn: document.querySelector("#testBtn"),
  status: document.querySelector("#status"),
  byteCount: document.querySelector("#byteCount"),
  inputType: document.querySelector("#inputType"),
  statVersion: document.querySelector("#statVersion"),
  statModules: document.querySelector("#statModules"),
  statEcc: document.querySelector("#statEcc"),
  statMask: document.querySelector("#statMask"),
  verifyResult: document.querySelector("#verifyResult"),
};

let current = null;
let renderTimer = null;

function eccFromValue(value) {
  return {
    L: QrCode.Ecc.LOW,
    M: QrCode.Ecc.MEDIUM,
    Q: QrCode.Ecc.QUARTILE,
    H: QrCode.Ecc.HIGH,
  }[value];
}

function eccName(ecc) {
  if (ecc === QrCode.Ecc.LOW) return "L";
  if (ecc === QrCode.Ecc.MEDIUM) return "M";
  if (ecc === QrCode.Ecc.QUARTILE) return "Q";
  if (ecc === QrCode.Ecc.HIGH) return "H";
  return "?";
}

function isHttpUrl(text) {
  try {
    const url = new URL(text);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function setStatus(message, type = "") {
  els.status.textContent = message;
  els.status.className = `status${type ? ` ${type}` : ""}`;
}

function updateInputMeta() {
  const text = els.payload.value;
  const bytes = new TextEncoder().encode(text).length;
  els.byteCount.textContent = `${bytes.toLocaleString()} byte${bytes === 1 ? "" : "s"}`;
  els.inputType.textContent = isHttpUrl(text) ? "HTTP(S) URL" : "Plain text";
}

function readOptions() {
  const minVersion = Number(els.minVersion.value);
  const maxVersion = Number(els.maxVersion.value);
  if (!Number.isInteger(minVersion) || !Number.isInteger(maxVersion) || minVersion < 1 || maxVersion > 40 || minVersion > maxVersion) {
    throw new Error("Version range must be between 1 and 40, and minimum cannot exceed maximum.");
  }
  return {
    text: els.payload.value,
    requestedEcc: eccFromValue(els.ecc.value),
    border: Number(els.border.value),
    outputSize: Number(els.size.value),
    boost: els.boost.value === "true",
    minVersion,
    maxVersion,
    mask: Number(els.mask.value),
    dark: els.darkColor.value,
    light: els.lightColor.value,
  };
}

function makeQr(options) {
  const segments = QrSegment.makeSegments(options.text);
  return QrCode.encodeSegments(
    segments,
    options.requestedEcc,
    options.minVersion,
    options.maxVersion,
    options.mask,
    options.boost,
  );
}

function drawToCanvas(qr, options, canvas = els.canvas) {
  const totalModules = qr.size + options.border * 2;
  const targetSize = options.outputSize;
  const scale = Math.max(1, Math.floor(targetSize / totalModules));
  const codeSize = totalModules * scale;
  const offset = Math.floor((targetSize - codeSize) / 2);

  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = options.light;
  ctx.fillRect(0, 0, targetSize, targetSize);
  ctx.fillStyle = options.dark;

  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) {
      if (qr.getModule(x, y)) {
        ctx.fillRect(offset + (x + options.border) * scale, offset + (y + options.border) * scale, scale, scale);
      }
    }
  }

  return { scale, actualSize: targetSize, codeSize, offset };
}

function svgEscape(value) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function makeSvg(qr, options) {
  const border = options.border;
  const dimension = qr.size + border * 2;
  let path = "";
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) {
      if (qr.getModule(x, y)) path += `M${x + border},${y + border}h1v1h-1z`;
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dimension} ${dimension}" shape-rendering="crispEdges">` +
    `<rect width="100%" height="100%" fill="${svgEscape(options.light)}"/>` +
    `<path d="${path}" fill="${svgEscape(options.dark)}"/>` +
    `</svg>\n`;
}

function render() {
  updateInputMeta();
  hideVerify();
  try {
    const options = readOptions();
    if (options.text.length === 0) {
      current = null;
      clearCanvas();
      updateStats(null);
      setStatus("Enter text or a URL to generate a QR code.");
      updateOpenability("");
      return;
    }

    const qr = makeQr(options);
    const renderInfo = drawToCanvas(qr, options);
    current = { qr, options, renderInfo, svg: makeSvg(qr, options) };
    updateStats(qr);
    updateOpenability(options.text);
    setStatus(`Generated ${renderInfo.actualSize} × ${renderInfo.actualSize} PNG preview using ${renderInfo.scale} pixels per module.`, "success");
  } catch (error) {
    current = null;
    clearCanvas();
    updateStats(null);
    updateOpenability("");
    setStatus(friendlyError(error), "error");
  }
}

function friendlyError(error) {
  const message = error instanceof Error ? error.message : String(error);
  if (/Data too long/i.test(message)) return "The input is too long for the selected settings. Lower error correction or allow a higher maximum version.";
  return message || "Could not generate the QR code.";
}

function updateStats(qr) {
  els.statVersion.textContent = qr ? String(qr.version) : "—";
  els.statModules.textContent = qr ? `${qr.size} × ${qr.size}` : "—";
  els.statEcc.textContent = qr ? eccName(qr.errorCorrectionLevel) : "—";
  els.statMask.textContent = qr ? String(qr.mask) : "—";
}

function updateOpenability(text) {
  const openable = isHttpUrl(text);
  els.clickTarget.classList.toggle("openable", openable);
  els.clickTarget.disabled = !openable;
  els.clickTarget.title = openable ? "Open encoded URL" : "QR preview";
}

function clearCanvas() {
  const ctx = els.canvas.getContext("2d");
  els.canvas.width = 512;
  els.canvas.height = 512;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, els.canvas.width, els.canvas.height);
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Could not create PNG image.")), "image/png");
  });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function copyPng() {
  if (!current) return setStatus("Generate a QR code first.", "error");
  try {
    const blob = await canvasToBlob(els.canvas);
    if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
      throw new Error("Image clipboard is not supported here. Use HTTPS (for example GitHub Pages) or download the PNG instead.");
    }
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    setStatus("PNG copied to clipboard.", "success");
  } catch (error) {
    setStatus(friendlyError(error), "error");
  }
}

async function downloadPng() {
  if (!current) return setStatus("Generate a QR code first.", "error");
  try {
    const blob = await canvasToBlob(els.canvas);
    downloadBlob(blob, "qr-code.png");
    setStatus("PNG download started.", "success");
  } catch (error) {
    setStatus(friendlyError(error), "error");
  }
}

function downloadSvg() {
  if (!current) return setStatus("Generate a QR code first.", "error");
  const blob = new Blob([current.svg], { type: "image/svg+xml;charset=utf-8" });
  downloadBlob(blob, "qr-code.svg");
  setStatus("SVG download started.", "success");
}

function openCurrentUrl() {
  if (!current || !isHttpUrl(current.options.text)) return false;
  window.open(current.options.text, "_blank", "noopener,noreferrer");
  return true;
}

async function verifyOrOpen() {
  if (!current) return setStatus("Generate a QR code first.", "error");
  hideVerify();

  if ("BarcodeDetector" in window) {
    try {
      const detector = new BarcodeDetector({ formats: ["qr_code"] });
      const results = await detector.detect(els.canvas);
      if (!results.length) {
        showVerify("Verification failed: the browser could not decode the generated image.", false);
        return;
      }
      const decoded = results[0].rawValue ?? "";
      const matches = decoded === current.options.text;
      showVerify(matches ? `Verified. Decoded content matches exactly: ${decoded}` : `Decoded, but content did not match exactly. Decoded: ${decoded}`, matches);
      if (matches && isHttpUrl(decoded)) {
        window.open(decoded, "_blank", "noopener,noreferrer");
      }
      return;
    } catch (error) {
      showVerify(`Built-in QR verification failed: ${friendlyError(error)}`, false);
    }
  }

  if (openCurrentUrl()) {
    showVerify("This browser does not expose a built-in QR decoder, so the encoded HTTP(S) URL was opened directly for a practical test.", true);
  } else {
    showVerify("This browser does not expose a built-in QR decoder. The QR image is still generated normally; test it with another device/camera or a browser that supports BarcodeDetector.", false);
  }
}

function showVerify(message, good) {
  els.verifyResult.hidden = false;
  els.verifyResult.className = `verify-result ${good ? "good" : "bad"}`;
  els.verifyResult.textContent = message;
}

function hideVerify() {
  els.verifyResult.hidden = true;
  els.verifyResult.textContent = "";
  els.verifyResult.className = "verify-result";
}

function scheduleRender() {
  updateInputMeta();
  clearTimeout(renderTimer);
  renderTimer = setTimeout(render, 180);
}

els.generateBtn.addEventListener("click", render);
els.clearBtn.addEventListener("click", () => {
  els.payload.value = "";
  render();
  els.payload.focus();
});
els.copyBtn.addEventListener("click", copyPng);
els.downloadPngBtn.addEventListener("click", downloadPng);
els.downloadSvgBtn.addEventListener("click", downloadSvg);
els.testBtn.addEventListener("click", verifyOrOpen);
els.clickTarget.addEventListener("click", () => openCurrentUrl());

for (const el of [els.payload, els.ecc, els.size, els.border, els.boost, els.minVersion, els.maxVersion, els.mask, els.darkColor, els.lightColor]) {
  el.addEventListener(el === els.payload ? "input" : "change", scheduleRender);
}

window.addEventListener("unhandledrejection", event => {
  setStatus(`Application error: ${friendlyError(event.reason)}`, "error");
});

clearCanvas();
updateInputMeta();
render();

})().catch(error => {
  const status = document.querySelector("#status");
  if (status) {
    status.textContent = `Application error: ${error instanceof Error ? error.message : String(error)}`;
    status.className = "status error";
  }
  console.error(error);
});
