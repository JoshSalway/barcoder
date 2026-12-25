import { useCallback, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import BarcodeRenderer from '../components/BarcodeRenderer';
import { getFormat, isQR, normalizeDigits } from '../services/barcode';
import storage from '../services/storage';
import BarcodeActions from '../components/BarcodeActions';

export default function DisplayPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const barcodeRef = useRef(null);
  const item = storage.getAll().find((i) => i.id === id);
  const renderKey = item ? `${item.id}:${item.format}:${item.digits}` : '';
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

  if (!item) return <Navigate to="/list" replace />;

  const formatInfo = getFormat(item.format);
  const canExport = renderState.key === renderKey && renderState.ready && !renderState.error;

  return (
    <div className="page display-page">
      <button className="back-btn" onClick={() => navigate('/list')}>
        ← Back
      </button>

      <h2 className="display-title">{item.title}</h2>
      <span className="display-format">{formatInfo.label}</span>

      <div className="display-barcode" ref={barcodeRef}>
        <BarcodeRenderer
          digits={item.digits}
          format={item.format}
          large
          onRenderChange={handleRenderChange}
        />
      </div>

      {renderState.key === renderKey && renderState.error && (
        <p role="alert" className="status-bar status-error">{renderState.error}</p>
      )}

      <BarcodeActions
        key={item.id}
        container={barcodeRef}
        value={normalizeDigits(item.digits, item.format)}
        qr={isQR(item.format)}
        title={item.title}
        canExport={canExport}
        stacked
      />
    </div>
  );
}
