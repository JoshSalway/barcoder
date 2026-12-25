import { useEffect, useRef, useState } from 'react';
import { downloadBarcodePng } from '../services/download';

export default function BarcodeActions({ container, value, qr, title, stacked = false, canExport = true }) {
  const [manual, setManual] = useState(0);
  const [notice, setNotice] = useState('');
  const [exporting, setExporting] = useState(false);
  const field = useRef(null);

  useEffect(() => {
    if (!manual) return;
    field.current?.focus();
    field.current?.select();
  }, [manual]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setManual(0);
      setNotice('Copied!');
    } catch {
      setManual((attempt) => attempt + 1);
      setNotice('Clipboard unavailable. Copy the selected text manually.');
    }
  }

  async function download() {
    if (!canExport) {
      setNotice('The barcode is not ready. Fix any validation errors or copy the text.');
      return;
    }
    setManual(0);
    setNotice('');
    setExporting(true);
    try {
      const started = await downloadBarcodePng(container.current, title, qr ? '' : value);
      if (!started) setNotice('The barcode is not ready. Try again or copy the text.');
    } catch {
      setNotice('PNG export failed. Try again or copy the text.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="barcode-actions">
      <div className={stacked ? 'action-row stacked' : 'action-row'}>
        <button type="button" className="btn btn-secondary" onClick={copy}>
          {qr ? 'Copy Content' : 'Copy Digits'}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={download}
          disabled={exporting || !canExport}
        >
          {exporting ? 'Preparing PNG…' : 'Download PNG'}
        </button>
      </div>
      <p role="status">{notice}</p>
      {manual > 0 && (
        <textarea
          ref={field}
          aria-label={qr ? 'QR content to copy' : 'Barcode digits to copy'}
          value={value}
          readOnly
          rows={qr ? 4 : 2}
        />
      )}
    </div>
  );
}
