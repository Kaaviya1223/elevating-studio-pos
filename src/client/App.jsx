// Top-level layout: a header with three tabs.
// We keep the current tab in plain React state instead of using a router library.

import { useState } from 'react';
import SellPage from './pages/SellPage.jsx';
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
        {/*
          Only the selected page is shown. Switching tabs unmounts the old page,
          so each page re-fetches fresh data (e.g. stock) when it opens again.
          The Sales page is built in Stage 4.
        */}
        {tab === 'Sell' && <SellPage />}
        {tab === 'Products' && <ProductsPage />}
        {tab === 'Sales' && <p className="muted">The Sales page is coming soon.</p>}
      </main>
    </div>
  );
}
