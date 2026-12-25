import { useCallback, useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import BarcodeRenderer from '../components/BarcodeRenderer';
import BottomNav from '../components/BottomNav';
import PageFooter from '../components/PageFooter';
import { getStatus, getFormat, FORMATS, isQR, isNumericFormat } from '../services/barcode';
import storage from '../services/storage';
import BarcodeActions from '../components/BarcodeActions';

const SAMPLE_PRESETS = [
  { label: 'EAN-13 Product', digits: '4006381333931', format: 'EAN13' },
  { label: 'Code 128 Alphanumeric', digits: 'BOX-1234', format: 'CODE128' },
  { label: 'QR URL', digits: 'https://barcoder.joshsalway.com', format: 'QR' },
];

const SCANNED_MAPPING_LABELS = new Set(['Data Matrix', 'Aztec', 'PDF417']);

export default function CreatePage() {
  const { search, state } = useLocation();
  const params = new URLSearchParams(search);
  // Links from older versions carry the code in the query. Move it out of the address straight away.
  if (params.has('digits') || params.has('format')) {
    return <Navigate to="/" replace state={Object.fromEntries(params)} />;
  }
  return <CreateForm initial={state ?? {}} />;
}

function CreateForm({ initial }) {
  const [digits, setDigits] = useState(initial.digits || '');
  const [selection, setSelection] = useState(initial.format || 'auto');
  const [scannedFrom, setScannedFrom] = useState(
    SCANNED_MAPPING_LABELS.has(initial.scannedFormat) ? initial.scannedFormat : ''
  );
  const [notice, setNotice] = useState('');
  const previewRef = useRef(null);
  const [title, setTitle] = useState('');
  const [saved, setSaved] = useState(false);

  const bs = getStatus(digits, selection);
  const qr = isQR(selection);
  const numericOnly = isNumericFormat(selection);
  const effectiveFormat = bs.resolvedFormat || selection;
  const renderKey = `${effectiveFormat}:${bs.normalized || ''}`;
  const [renderState, setRenderState] = useState({ key: '', ready: false, error: null });

  const handleRenderChange = useCallback(
    ({ ready, error }) => {
      setRenderState((prev) =>
        prev.key === renderKey && prev.ready === ready && prev.error === error
          ? prev
          : { key: renderKey, ready, error }
      );
    },
    [renderKey]
  );

  const renderReady = Boolean(bs.normalized) && renderState.key === renderKey && renderState.ready;
  const renderError = renderState.key === renderKey ? renderState.error : null;
  const errorMessage = bs.error || renderError;
  const canExport = Boolean(bs.normalized) && renderReady && !errorMessage;

  const autoOptionLabel =
    selection === 'auto' && bs.normalized && bs.resolvedFormat
      ? `Auto-detect (${getFormat(bs.resolvedFormat).label})`
      : 'Auto-detect';

  function handleSave() {
    if (!bs.normalized || errorMessage) return;
    try {
      storage.save({
        title: title.trim() || bs.normalized,
        digits: bs.normalized,
        format: effectiveFormat,
      });
      setNotice('');
    } catch {
      setSaved(false);
      setNotice('Could not save on this device. Download the PNG to keep a copy.');
      return;
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  function applySample(sample) {
    setDigits(sample.digits);
    setSelection(sample.format);
    setScannedFrom('');
    setNotice('');
    setSaved(false);
  }

  return (
    <div className="page create-page">
      <h1>Create Barcode</h1>
      <p className="tagline">Free, no sign-up. Saved barcodes stay on this device.</p>

      <div className="sample-bar" aria-label="Try a sample">
        <span className="sample-label">Try a sample:</span>
        <div className="sample-chips">
          {SAMPLE_PRESETS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              className="sample-chip"
              onClick={() => applySample(sample)}
            >
              {sample.label}
            </button>
          ))}
        </div>
      </div>

      {scannedFrom && (
        <p role="status" className="status-bar status-info">
          Scanned {scannedFrom} code — opened as {getFormat(selection).label} for creation ({scannedFrom} encoding is not supported).
        </p>
      )}

      <div className="input-group">
        <label htmlFor="digits-input">{qr ? 'Content' : 'Digits'}</label>
        <input
          id="digits-input"
          type="text"
          inputMode={numericOnly ? 'numeric' : 'text'}
          placeholder={
            qr
              ? 'Enter text or URL'
              : numericOnly
                ? 'Enter barcode digits'
                : 'Enter digits or text'
          }
          value={digits}
          onChange={(e) => {
            setDigits(e.target.value);
            setScannedFrom('');
            setNotice('');
            setSaved(false);
          }}
          autoFocus
        />
      </div>

      <div className="input-group">
        <label htmlFor="format-select">Format</label>
        <select
          id="format-select"
          value={selection}
          onChange={(e) => {
            setSelection(e.target.value);
            setScannedFrom('');
            setNotice('');
            setSaved(false);
          }}
        >
          {FORMATS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.value === 'auto' ? autoOptionLabel : f.label}
            </option>
          ))}
        </select>
      </div>

      {digits && (errorMessage
        ? <p className="status-bar status-error" role="alert">{errorMessage}</p>
        : bs.status
          ? <p className="status-bar status-ok">{bs.status}</p>
          : null
      )}

      {bs.normalized && (
        <div className="barcode-preview" ref={previewRef}>
          <BarcodeRenderer
            digits={bs.normalized}
            format={effectiveFormat}
            onRenderChange={handleRenderChange}
          />
        </div>
      )}

      {bs.normalized && (
        <BarcodeActions
          key={renderKey}
          container={previewRef}
          value={bs.normalized}
          qr={qr}
          title={title.trim() || bs.normalized}
          canExport={canExport}
        />
      )}

      <div className="save-section">
        <div className="input-group">
          <label htmlFor="title-input">Title (optional)</label>
          <input
            id="title-input"
            type="text"
            placeholder="e.g. Loyalty Card"
            value={title}
            onChange={(e) => { setTitle(e.target.value); setSaved(false); }}
          />
        </div>
        <button
          className="btn btn-primary btn-full"
          aria-live="polite"
          onClick={handleSave}
          disabled={!bs.normalized || Boolean(errorMessage)}
        >
          {saved ? 'Saved!' : 'Save Barcode'}
        </button>
      </div>

      {notice && <p role="alert" className="status-bar status-error">{notice}</p>}
      <PageFooter />
      <BottomNav />
    </div>
  );
}
