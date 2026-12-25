import { Routes, Route } from 'react-router-dom';
import CreatePage from './pages/CreatePage';
import ScanPage from './pages/ScanPage';
import ListPage from './pages/ListPage';
import DisplayPage from './pages/DisplayPage';
import PrivacyPage from './pages/PrivacyPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<CreatePage />} />
      <Route path="/scan" element={<ScanPage />} />
      <Route path="/list" element={<ListPage />} />
      <Route path="/display/:id" element={<DisplayPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
