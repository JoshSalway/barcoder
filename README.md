# Barcoder

**Live app:** [https://barcoder.joshsalway.com](https://barcoder.joshsalway.com)

A Progressive Web App to create, scan, and manage barcodes 100% locally in your browser. Built for situations where product barcodes are damaged, missing, or hard to scan.

## Problem

Items with damaged or missing barcodes fail to scan at the register. Staff have to type long barcode numbers manually, which is slow and error-prone. This app lets you:

1. **Scan** a barcode with your phone camera or from a photo
2. **Create** a barcode by typing the digits — the app generates a scannable barcode
3. **Save** frequently-needed barcodes for quick access next time

You can then display the generated barcode on your phone screen or download it as a PNG and scan it directly at the register.

## Features

- **Barcode creation (22 formats)** — QR Code, EAN-13, EAN-8, EAN-5, EAN-2, UPC-A, UPC-E, Code 128 (Auto / A / B / C), Code 39, Code 93, ITF-14, ITF, MSI (Standard, Mod 10, Mod 11, Mod 10/10, Mod 11/10), Pharmacode, and Codabar
- **Photo scanning (13 formats)** — EAN-13, EAN-8, UPC-A, Code 128, Code 39, Code 93, ITF, Codabar, DataBar, QR, Data Matrix, Aztec, and PDF417, with image preprocessing (contrast enhancement, sharpening, binarization) for damaged barcodes. Other formats, including UPC-E, can be created but not scanned
- **Live camera scanning (12 formats)** — real-time barcode detection from your camera feed across all 13 photo-scannable formats except Codabar
- **Check digit & format validation** — automatically validates inputs and appends check digits for EAN-13, EAN-8, UPC-A, and ITF-14
- **PNG export & copy** — export generated barcodes with quiet zones as PNG images or copy the encoded value
- **Sequence detection** — detect gaps in saved numeric barcode sequences
- **Save & organize** — save barcodes with custom titles, search, edit, and delete (stored locally in `localStorage`)
- **Offline-first PWA & local privacy** — installable, works offline even with adblockers enabled, and processes all barcode generation and scanning 100% locally in the browser (see `/privacy`)

## Tech Stack

- React 19 + Vite
- React Router DOM v7
- JsBarcode (1D barcode rendering)
- qrcode (QR code rendering)
- @zxing/browser + @zxing/library (barcode scanning)
- PWA with Service Worker (offline support)
- localStorage for data persistence

## Getting Started

```bash
npm install
npm run dev
```

## Checks

```bash
npm run lint
npm run test:unit
npx playwright install chromium webkit   # once
npm test                                 # builds, then scans an image of each format
```

`PORT=5000 npm test` uses another port.
