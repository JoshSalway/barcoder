import { useRef } from 'react';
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

  if (!item) return <Navigate to="/list" replace />;

  const formatInfo = getFormat(item.format);

  return (
    <div className="page display-page">
      <button className="back-btn" onClick={() => navigate('/list')}>
        ← Back
      </button>

      <h2 className="display-title">{item.title}</h2>
      <span className="display-format">{formatInfo.label}</span>

      <div className="display-barcode" ref={barcodeRef}>
        <BarcodeRenderer digits={item.digits} format={item.format} large />
      </div>

      <BarcodeActions
        key={item.id}
        container={barcodeRef}
        value={normalizeDigits(item.digits, item.format)}
        qr={isQR(item.format)}
        title={item.title}
        stacked
      />
    </div>
  );
}
