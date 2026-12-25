import { Link } from 'react-router-dom';
import BottomNav from '../components/BottomNav';

export default function NotFoundPage() {
  return (
    <div className="page not-found-page">
      <h1>Page not found</h1>
      <p className="tagline">
        That page doesn&apos;t exist. You can create, scan, or view your saved barcodes below.
      </p>
      <div className="action-row">
        <Link to="/" className="btn btn-primary btn-full">
          Go to Create
        </Link>
        <Link to="/scan" className="btn btn-secondary btn-full">
          Scan Barcode
        </Link>
      </div>
      <BottomNav />
    </div>
  );
}
