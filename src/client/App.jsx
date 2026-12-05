// Top-level layout: a header with three tabs.
// We keep the current tab in plain React state instead of using a router library.

import { useState } from 'react';
import SellPage from './pages/SellPage.jsx';
import ProductsPage from './pages/ProductsPage.jsx';
import SalesPage from './pages/SalesPage.jsx';

const TABS = ['Sell', 'Products', 'Sales'];

export default function App() {
  const [tab, setTab] = useState('Sell');

  // The cart lives here, not in SellPage. App is never unmounted, so the
  // cart survives when the user switches to another tab and back.
  const [cart, setCart] = useState([]);

  // Total number of items in the cart, shown on the Sell tab button.
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <div className="app">
      <header className="header">
        <h1>
          <span aria-hidden="true">☕</span> Café POS
        </h1>
        <nav>
          {TABS.map((name) => (
            <button
              key={name}
              className={name === tab ? 'tab active' : 'tab'}
              onClick={() => setTab(name)}
            >
              {name}
              {name === 'Sell' && cartCount > 0 && ` (${cartCount})`}
            </button>
          ))}
        </nav>
      </header>

      <main>
        {/*
          Only the selected page is shown. Switching tabs unmounts the old page,
          so each page re-fetches fresh data (e.g. stock) when it opens again.
        */}
        {tab === 'Sell' && <SellPage cart={cart} setCart={setCart} />}
        {tab === 'Products' && <ProductsPage />}
        {tab === 'Sales' && <SalesPage />}
      </main>
    </div>
  );
}
