import { Link } from 'react-router-dom';

export default function PageFooter() {
  return (
    <footer className="page-footer">
      <span>100% local in your browser</span>
      <span aria-hidden="true">·</span>
      <Link to="/privacy">Privacy</Link>
    </footer>
  );
}
