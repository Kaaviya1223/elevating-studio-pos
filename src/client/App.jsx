// Top-level layout: a header with three tabs.
// We keep the current tab in plain React state instead of using a router library.

import { useState } from 'react';
import ProductsPage from './pages/ProductsPage.jsx';

const TABS = ['Sell', 'Products', 'Sales'];

export default function App() {
  const [tab, setTab] = useState('Sell');

  return (
    <div className="app">
      <header className="header">
        <h1>Café POS</h1>
        <nav>
          {TABS.map((name) => (
            <button
              key={name}
              className={name === tab ? 'tab active' : 'tab'}
              onClick={() => setTab(name)}
            >
              {name}
            </button>
          ))}
        </nav>
      </header>

      <main>
        {/* Only the selected page is shown. Sell and Sales are built in later stages. */}
        {tab === 'Products' && <ProductsPage />}
        {tab !== 'Products' && <p className="muted">The {tab} page is coming soon.</p>}
      </main>
    </div>
  );
}
