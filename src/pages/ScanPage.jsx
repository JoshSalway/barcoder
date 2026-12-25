import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { DecodeHintType, BarcodeFormat } from '@zxing/library';
import BottomNav from '../components/BottomNav';
import PageFooter from '../components/PageFooter';
import { preprocessForBarcode } from '../services/imagePreprocess';

// Map @zxing BarcodeFormat enum to our format values
const ZXING_TO_FORMAT = {
  [BarcodeFormat.QR_CODE]: 'QR',
  [BarcodeFormat.EAN_13]: 'EAN13',
  [BarcodeFormat.EAN_8]: 'EAN8',
  [BarcodeFormat.UPC_A]: 'UPC',
  [BarcodeFormat.UPC_E]: 'UPCE',
  [BarcodeFormat.CODE_128]: 'CODE128',
  [BarcodeFormat.CODE_39]: 'CODE39',
  [BarcodeFormat.CODE_93]: 'CODE93',
  [BarcodeFormat.ITF]: 'ITF',
  [BarcodeFormat.CODABAR]: 'codabar',
  [BarcodeFormat.DATA_MATRIX]: 'QR',  // closest we support
  [BarcodeFormat.AZTEC]: 'QR',
  [BarcodeFormat.PDF_417]: 'CODE128',
};

const REMAPPED_2D_FORMATS = {
  [BarcodeFormat.DATA_MATRIX]: 'Data Matrix',
  [BarcodeFormat.AZTEC]: 'Aztec',
  [BarcodeFormat.PDF_417]: 'PDF417',
};

const SCAN_HINTS = (() => {
  const hints = new Map();
  hints.set(DecodeHintType.TRY_HARDER, true);
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [
    BarcodeFormat.QR_CODE, BarcodeFormat.DATA_MATRIX,
    BarcodeFormat.EAN_13, BarcodeFormat.EAN_8,
    BarcodeFormat.UPC_A, BarcodeFormat.UPC_E,
    BarcodeFormat.CODE_128, BarcodeFormat.CODE_39, BarcodeFormat.CODE_93,
    BarcodeFormat.ITF, BarcodeFormat.CODABAR,
    BarcodeFormat.RSS_14,
    BarcodeFormat.AZTEC, BarcodeFormat.PDF_417,
  ]);
  return hints;
})();

// Router state, never the URL: codes can hold secrets such as Wi-Fi passwords, and URLs reach the server.
function buildResultState(result) {
  let text = result.getText();
  const barcodeFormat = result.getBarcodeFormat();
  let format = ZXING_TO_FORMAT[barcodeFormat] || 'auto';
  // DataBar holds a 14-digit GTIN. A leading 0 means it is an EAN-13; otherwise 14-digit ITF-14.
  if (barcodeFormat === BarcodeFormat.RSS_14) {
    text = text.replace(/^0(?=\d{13}$)/, '');
    if (/^\d{13}$/.test(text)) format = 'EAN13';
    else if (/^\d{14}$/.test(text)) format = 'ITF14';
  }
  return { digits: text, format, scannedFormat: REMAPPED_2D_FORMATS[barcodeFormat] };
}

export default function ScanPage() {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  const controlsRef = useRef(null);
  const mountedRef = useRef(true);
  const photoDecodeIdRef = useRef(0);
  const activePhotoUrlRef = useRef(null);
  const [error, setError] = useState(null);
  const [scanning, setScanning] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      photoDecodeIdRef.current += 1;
      if (activePhotoUrlRef.current) {
        URL.revokeObjectURL(activePhotoUrlRef.current);
        activePhotoUrlRef.current = null;
      }
    };
  }, []);

  const stopScanning = useCallback(() => {
    if (controlsRef.current) {
      controlsRef.current.stop();
      controlsRef.current = null;
    }
    setScanning(false);
  }, []);

  useEffect(() => {
    if (!scanning) return;

    let active = true;
    const reader = new BrowserMultiFormatReader();

    reader.decodeFromVideoDevice(undefined, videoRef.current, (result, err) => {
      if (!active) return;
      if (result) {
        stopScanning();
        navigate('/', { state: buildResultState(result) });
      }
      if (err && err.name !== 'NotFoundException') {
        // Real camera errors handled by catch below
      }
    }).then((controls) => {
      if (!active) controls.stop();
      else controlsRef.current = controls;
    }).catch(() => {
      if (!active) return;
      setScanning(false);
      setError('Camera access denied or unavailable. Upload a photo or type your code manually.');
    });

    return () => {
      active = false;
      controlsRef.current?.stop();
      controlsRef.current = null;
    };
  }, [scanning, navigate, stopScanning]);

  function handlePhotoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    stopScanning(); // otherwise Try Again finds `scanning` still true and never restarts the camera
    setProcessing(true);
    setError(null);

    const decodeId = ++photoDecodeIdRef.current;
    const isCancelled = () => !mountedRef.current || photoDecodeIdRef.current !== decodeId;

    if (activePhotoUrlRef.current) {
      URL.revokeObjectURL(activePhotoUrlRef.current);
      activePhotoUrlRef.current = null;
    }

    const img = new Image();
    const url = URL.createObjectURL(file);
    activePhotoUrlRef.current = url;

    const cleanupUrl = () => {
      URL.revokeObjectURL(url);
      if (activePhotoUrlRef.current === url) activePhotoUrlRef.current = null;
    };

    img.onload = async () => {
      try {
        if (isCancelled()) return;
        const w = img.naturalWidth;
        const h = img.naturalHeight;

        // Region crops to try
        const regions = [
          { sx: 0, sy: 0, sw: w, sh: h },
          { sx: w * 0.2, sy: h * 0.2, sw: w * 0.6, sh: h * 0.6 },
          { sx: 0, sy: h * 0.4, sw: w, sh: h * 0.6 },
          { sx: 0, sy: 0, sw: w, sh: h * 0.6 },
          { sx: 0, sy: h * 0.25, sw: w, sh: h * 0.5 },
        ];

        let found = null;
        for (const { sx, sy, sw, sh } of regions) {
          if (isCancelled()) return;
          const canvas = document.createElement('canvas');
          canvas.width = sw;
          canvas.height = sh;
          canvas.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

          // Try original and preprocessed variants
          const variants = preprocessForBarcode(canvas);
          for (const variant of variants) {
            if (isCancelled()) return;
            const reader = new BrowserMultiFormatReader(SCAN_HINTS);
            try {
              found = await reader.decodeFromCanvas(variant);
              if (isCancelled()) return;
              if (found) break;
            } catch {
              // Try next variant
            }
          }
          if (found) break;
        }

        if (isCancelled()) return;
        if (found) {
          navigate('/', { state: buildResultState(found) });
        } else {
          setError('Could not find a barcode in this image. Try cropping closer to the barcode.');
        }
      } finally {
        cleanupUrl();
        if (!isCancelled()) setProcessing(false);
      }
    };
    img.onerror = () => {
      cleanupUrl();
      if (isCancelled()) return;
      setProcessing(false);
      setError('Could not load the image. Please try a different photo.');
    };
    img.src = url;
    e.target.value = '';
  }

  return (
    <div className="page scan-page">
      <h1>Scan Barcode</h1>

      {error ? (
        <div className="error-box" role="alert">
          <p>{error}</p>
          <button className="btn btn-primary" onClick={() => { setError(null); setScanning(true); }}>
            Try Again
          </button>
        </div>
      ) : (
        <div className="camera-container">
          <video ref={videoRef} className="camera-video" muted playsInline />
          <div className="scan-overlay">
            <div className="scan-line" />
          </div>
          <p className="scan-hint">Point camera at a barcode</p>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoUpload}
        style={{ display: 'none' }}
      />

      <button
        className="btn btn-secondary btn-full"
        onClick={() => fileInputRef.current?.click()}
        disabled={processing}
        style={{ marginTop: '1rem' }}
      >
        {processing ? 'Analyzing photo...' : 'Upload Photo'}
      </button>

      <button
        className="btn btn-secondary btn-full"
        onClick={() => navigate('/')}
        style={{ marginTop: '0.75rem' }}
      >
        Or type digits manually
      </button>

      <PageFooter />
      <BottomNav />
    </div>
  );
}
