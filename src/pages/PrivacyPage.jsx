import { Link } from 'react-router-dom';
import BottomNav from '../components/BottomNav';

export default function PrivacyPage() {
  return (
    <div className="page privacy-page">
      <Link to="/" className="back-btn">
        ← Back to Create
      </Link>

      <article className="content">
        <h1>Privacy</h1>

        <section className="privacy-section">
          <h2>100% local barcode processing</h2>
          <p>
            Barcode generation, live camera scanning, and photo scanning all run
            100% locally in your browser. Zero barcode digits, QR payloads,
            camera frames, or uploaded photos are sent to any server when you
            create, scan, or save a code.
          </p>
          <p>
            One exception: older versions of Barcoder put the code in the page
            address (<code>/?digits=...</code>). Those links still open, but
            your browser may send that address to our web host when it loads
            one. Barcoder no longer makes these links, and removes the code
            from the address as soon as the page opens.
          </p>
        </section>

        <section className="privacy-section">
          <h2>Saved barcodes stay on your device</h2>
          <p>
            No account or sign-up is required. Any barcodes and titles you save
            are stored only in your browser&apos;s local storage on this device
            and can be deleted at any time from the Saved tab or by clearing
            browser site data.
          </p>
        </section>

        <section className="privacy-section">
          <h2>Offline support</h2>
          <p>
            Barcoder installs a service worker that caches the app shell on your
            device so creating, viewing, and scanning barcodes continue to work
            offline.
          </p>
        </section>

        <section className="privacy-section">
          <h2>Optional website analytics &amp; opt-out</h2>
          <p>
            On the hosted site (<code>barcoder.joshsalway.com</code>), optional
            website analytics (Google Analytics and PostHog EU) are{' '}
            <strong>off by default</strong> and only run if you explicitly opt
            in via the <strong>Analytics settings</strong> control.
          </p>
          <p>
            Analytics never record sessions, form inputs, or barcode contents —
            only basic public page visits. Browser{' '}
            <strong>Global Privacy Control (GPC)</strong> and{' '}
            <strong>Do Not Track (DNT)</strong> signals are respected
            automatically. You can change or opt out of your choice at any time
            from <strong>Analytics settings</strong> or by clearing site
            storage, and blocking <code>/website-analytics.js</code> with an
            adblocker will not affect the app or offline mode.
          </p>
        </section>
      </article>

      <BottomNav />
    </div>
  );
}
