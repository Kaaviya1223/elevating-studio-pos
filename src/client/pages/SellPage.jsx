// Sell page: product buttons on the left, the cart on the right.
// After a successful checkout the cart is replaced by the receipt.
//
// Props:
//   cart    - list of { productId, quantity }. It lives in App (not here)
//             so it survives switching tabs.
//   setCart - the state setter for the cart, also from App.

import { useEffect, useState } from 'react';
import { getProducts, checkout } from '../api.js';
import { formatCents } from '../money.js';
import { isLowStock, filterProducts } from '../productHelpers.js';
import Receipt from '../components/Receipt.jsx';

export default function SellPage({ cart, setCart }) {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [receipt, setReceipt] = useState(null); // the last completed sale, or null
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true); // true until the first load finishes

  async function loadProducts() {
    try {
      const list = await getProducts();
      setProducts(list);
      // The cart may hold a product that was deleted on the Products tab
      // while we were away. Drop those lines so they can't be sent.
      setCart((current) =>
        current.filter((line) => list.some((product) => product.id === line.productId))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  // How many of a product are already in the cart (0 if none).
  function quantityInCart(productId) {
    return cart.find((line) => line.productId === productId)?.quantity || 0;
  }

  // Add 1 (or remove 1 when change is -1). A line that reaches 0 is removed.
  function changeQuantity(productId, change) {
    setError('');
    setCart((current) => {
      const exists = current.some((line) => line.productId === productId);
      const updated = exists
        ? current.map((line) =>
            line.productId === productId ? { ...line, quantity: line.quantity + change } : line
          )
        : [...current, { productId, quantity: change }];
      return updated.filter((line) => line.quantity > 0);
    });
  }

  function removeLine(productId) {
    setCart((current) => current.filter((line) => line.productId !== productId));
  }

  // Cart lines joined with product details, for display.
  // A line whose product is not (yet) in the list is skipped.
  const cartLines = cart
    .map((line) => ({ ...line, product: products.find((p) => p.id === line.productId) }))
    .filter((line) => line.product);

  // Tiles that match the search box (all of them when it is empty).
  const visibleProducts = filterProducts(products, search);

  // This total is ONLY for display. The server works out the real total.
  const displayTotal = cartLines.reduce(
    (sum, line) => sum + line.product.price_cents * line.quantity,
    0
  );

  async function handleCheckout() {
    setBusy(true);
    setError('');
    try {
      // Only ids and quantities are sent, never prices.
      const sale = await checkout(cart.map(({ productId, quantity }) => ({ productId, quantity })));
      setReceipt(sale);
      setCart([]);
    } catch (err) {
      setError(err.message); // e.g. "Only 3 × Croissant left in stock"
    } finally {
      setBusy(false);
      loadProducts(); // refresh stock numbers either way
    }
  }

  return (
    <section className="sell-layout">
      {/* Left: search box and products to pick from */}
      <div>
        <input
          type="search"
          className="search"
          placeholder="Search products…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="product-grid">
          {/* Search only hides tiles; it never changes what is in the cart. */}
          {visibleProducts.map((product) => {
            const left = product.stock - quantityInCart(product.id);
            return (
              <button
                key={product.id}
                className={[
                  'product-tile',
                  isLowStock(product) ? 'low-stock' : '',
                  product.stock === 0 ? 'sold-out' : '',
                ].join(' ')}
                disabled={left <= 0 || receipt !== null}
                onClick={() => changeQuantity(product.id, 1)}
              >
                <strong>{product.name}</strong>
                <span className="tile-price">{formatCents(product.price_cents)}</span>
                <span className="small stock-text">
                  {product.stock === 0
                    ? 'Sold out'
                    : isLowStock(product)
                      ? `Low stock: ${product.stock} left`
                      : `${product.stock} in stock`}
                </span>
              </button>
            );
          })}
        </div>

        {loading && <p className="muted">Loading products…</p>}
        {!loading && products.length === 0 && (
          <p className="muted">No products. Add some on the Products tab.</p>
        )}
        {products.length > 0 && visibleProducts.length === 0 && (
          <p className="muted">No products match "{search}".</p>
        )}
      </div>

      {/* Right: either the receipt or the cart */}
      <div>
        {receipt ? (
          <Receipt sale={receipt} onClose={() => setReceipt(null)} closeLabel="New sale" />
        ) : (
          <div className="card cart">
            <h2>Cart</h2>

            {cartLines.length === 0 && <p className="muted">Tap a product to add it.</p>}

            {cartLines.map(({ productId, quantity, product }) => (
              <div key={productId} className="cart-line">
                <div className="cart-name">
                  {product.name}
                  <div className="muted small">{formatCents(product.price_cents)} each</div>
                  {/* Stock may have been lowered on the Products tab after this was added. */}
                  {quantity > product.stock && (
                    <div className="error small">Only {product.stock} in stock</div>
                  )}
                </div>
                <div className="cart-qty">
                  <button onClick={() => changeQuantity(productId, -1)}>−</button>
                  <span>{quantity}</span>
                  <button
                    onClick={() => changeQuantity(productId, 1)}
                    disabled={quantity >= product.stock}
                  >
                    +
                  </button>
                </div>
                <div className="num">{formatCents(product.price_cents * quantity)}</div>
                <button className="danger small" onClick={() => removeLine(productId)}>
                  ✕
                </button>
              </div>
            ))}

            <div className="cart-total">
              <span>Total</span>
              <strong>{formatCents(displayTotal)}</strong>
            </div>

            {error && <p className="error">{error}</p>}

            <div className="form-actions">
              <button
                className="primary"
                onClick={handleCheckout}
                disabled={cartLines.length === 0 || busy}
              >
                {busy ? 'Processing…' : 'Checkout'}
              </button>
              <button onClick={() => setCart([])} disabled={cart.length === 0 || busy}>
                Clear
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
