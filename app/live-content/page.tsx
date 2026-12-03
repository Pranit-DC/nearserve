import LiveContentDisplay from "@/components/live-content-display";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Live Content Feed | NearServe",
  description: "Real-time content updates powered by Firebase Firestore",
};

export default function LiveContentPage() {
  return (
    <div className="site-width market-section live-feed-page">
      <header className="mb-6">
        <h1 className="text-4xl mb-2">Live Content Feed</h1>
        <p className="text-muted-foreground">Firestore updates appear here automatically.</p>
      </header>

      <LiveContentDisplay showConnectionStatus maxItems={10} className="mb-8" />

      <details className="content-disclosure">
        <summary>How to test the feed</summary>
        <div className="disclosure-body space-y-4">
          <p>The feed listens for additions, edits, and deletions in the <code>refresh_data</code> collection.</p>

          <section>
            <h2>Firebase Console</h2>
            <ol className="list-decimal ps-5">
              <li>Open Firestore Database and select <code>refresh_data</code>.</li>
              <li>Add a document with <code>title</code> and <code>message</code> string fields.</li>
            </ol>
          </section>

          <section>
            <h2>Firebase SDK</h2>
            <pre className="bg-muted rounded p-3 overflow-x-auto text-sm mt-1"><code>{`import { db } from '@/lib/firebase-client';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

await addDoc(collection(db, 'refresh_data'), {
  title: 'Sample update',
  message: 'The feed received a new item.',
  timestamp: serverTimestamp()
});`}</code></pre>
          </section>

          <section>
            <h2>Test API</h2>
            <p>Send a request to <code>POST /api/test-content</code> to add a test item.</p>
          </section>
        </div>
      </details>

      <details className="content-disclosure">
        <summary>Technical details</summary>
        <div className="disclosure-body">
          <p>The feed uses Firestore’s <code>onSnapshot</code> listener through a TypeScript hook. It reconnects automatically and shows connection errors on the page.</p>
        </div>
      </details>
    </div>
  );
}
