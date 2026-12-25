import { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';
import { resolveFormat, normalizeDigits, isQR } from '../services/barcode';

function clearSvg(svg) {
  if (!svg) return;
  svg.innerHTML = '';
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.removeAttribute('viewBox');
  svg.removeAttribute('data-rendered');
}

function clearCanvas(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  canvas.width = 0;
  canvas.height = 0;
  canvas.removeAttribute('data-rendered');
}

export default function BarcodeRenderer({ digits, format = 'auto', large = false, onRenderChange }) {
  const svgRef = useRef(null);
  const canvasRef = useRef(null);
  const onRenderChangeRef = useRef(onRenderChange);
  const qr = isQR(format);
  const normalized = normalizeDigits(digits, format);
  const resolvedFormat = resolveFormat(normalized, format);

  useEffect(() => {
    onRenderChangeRef.current = onRenderChange;
  }, [onRenderChange]);

  // 1D barcode via JsBarcode
  useEffect(() => {
    if (qr) return;
    const svg = svgRef.current;
    if (!svg || !normalized) {
      clearSvg(svg);
      onRenderChangeRef.current?.({ ready: false, error: null });
      return;
    }
    try {
      JsBarcode(svg, normalized, {
        format: resolvedFormat,
        width: large ? 3 : 2,
        height: large ? 160 : 100,
        displayValue: false,
        margin: 0,
        background: '#ffffff',
        lineColor: '#000000',
      });
      svg.setAttribute('data-rendered', 'true');
      onRenderChangeRef.current?.({ ready: true, error: null });
    } catch (err) {
      clearSvg(svg);
      onRenderChangeRef.current?.({
        ready: false,
        error: err instanceof Error ? err.message : 'Unable to render barcode for this format',
      });
    }
  }, [normalized, resolvedFormat, large, qr]);

  // QR code via qrcode library
  useEffect(() => {
    if (!qr) return;
    const canvas = canvasRef.current;
    if (!canvas || !normalized) {
      clearCanvas(canvas);
      onRenderChangeRef.current?.({ ready: false, error: null });
      return;
    }
    let cancelled = false;
    QRCode.toCanvas(canvas, normalized, {
      width: large ? 280 : 200,
      margin: 1,
      color: { dark: '#000000', light: '#ffffff' },
    }).then(() => {
      if (cancelled) return;
      canvas.setAttribute('data-rendered', 'true');
      onRenderChangeRef.current?.({ ready: true, error: null });
    }).catch((err) => {
      if (cancelled) return;
      clearCanvas(canvas);
      onRenderChangeRef.current?.({
        ready: false,
        error: err instanceof Error ? err.message : 'Unable to render QR code',
      });
    });
    return () => {
      cancelled = true;
    };
  }, [normalized, large, qr]);

  if (!digits) return null;

  return (
    <div className={`barcode-render ${large ? 'barcode-large' : ''}`}>
      {qr ? (
        <canvas ref={canvasRef} style={{ maxWidth: '100%', height: 'auto' }} />
      ) : (
        <svg ref={svgRef} />
      )}
      <div className={`barcode-digits ${large ? 'digits-large' : ''}`}>
        {normalized}
      </div>
    </div>
  );
}
