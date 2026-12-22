import { useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import BarcodeRenderer from '../components/BarcodeRenderer';
import BottomNav from '../components/BottomNav';
import { getStatus, FORMATS, isQR } from '../services/barcode';
import storage from '../services/storage';
import BarcodeActions from '../components/BarcodeActions';

// In auto mode, switch the dropdown to a specifically detected format
// (not the CODE128 catch-all) so the user sees what was recognised.
const DETECTED_FORMATS = new Set(['EAN13', 'EAN8', 'UPC', 'ITF14']);
function pickFormat(digits, format) {
  if (format !== 'auto') return format;
  const s = getStatus(digits, 'auto');
  return s.normalized && DETECTED_FORMATS.has(s.resolvedFormat) ? s.resolvedFormat : 'auto';
}

export default function CreatePage() {
  const [searchParams] = useSearchParams();
  const [digits, setDigits] = useState(searchParams.get('digits') || '');
  const [selection, setSelection] = useState(searchParams.get('format') || 'auto');
  const format = pickFormat(digits, selection);
  const [notice, setNotice] = useState('');
  const previewRef = useRef(null);
  const [title, setTitle] = useState('');
  const [saved, setSaved] = useState(false);

  const bs = getStatus(digits, format);
  const qr = isQR(format);

  function handleSave() {
    if (!bs.normalized) return;
    try {
      storage.save({
        title: title.trim() || bs.normalized,
        digits: bs.normalized,
        format: bs.resolvedFormat || format,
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

  return (
    <div className="page create-page">
      <h1>Create Barcode</h1>
      <p className="tagline">Free, no sign-up. Saved barcodes stay on this device.</p>

      <div className="input-group">
        <label htmlFor="digits-input">{qr ? 'Content' : 'Digits'}</label>
        <input
          id="digits-input"
          type="text"
          inputMode={qr ? 'text' : 'numeric'}
          placeholder={qr ? 'Enter text or URL' : 'Enter barcode digits'}
          value={digits}
          onChange={(e) => {
            setDigits(e.target.value);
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
          value={format}
          onChange={(e) => { setSelection(e.target.value); setNotice(''); setSaved(false); }}
        >
          {FORMATS.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </select>
      </div>

      {digits && (bs.error
        ? <p className="status-bar status-error">{bs.error}</p>
        : bs.status
          ? <p className="status-bar status-ok">{bs.status}</p>
          : null
      )}

      {bs.normalized && (
        <div className="barcode-preview" ref={previewRef}>
          <BarcodeRenderer digits={bs.normalized} format={bs.resolvedFormat || format} />
        </div>
      )}

      {bs.normalized && (
        <BarcodeActions
          key={JSON.stringify([format, bs.normalized])}
          container={previewRef}
          value={bs.normalized}
          qr={qr}
          title={title.trim() || bs.normalized}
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
          disabled={!bs.normalized}
        >
          {saved ? 'Saved!' : 'Save Barcode'}
        </button>
      </div>

      {notice && <p role="alert" className="status-bar status-error">{notice}</p>}
      <BottomNav />
    </div>
  );
}
