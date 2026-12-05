// Products page: a form at the top (add or edit) and a table of all products,
// with a search box and a warning for products that are low on stock.

import { useEffect, useState } from 'react';
import { getProducts, createProduct, updateProduct, deleteProduct } from '../api.js';
import { formatCents } from '../money.js';
import { LOW_STOCK_THRESHOLD, isLowStock, filterProducts } from '../productHelpers.js';
import ProductForm from '../components/ProductForm.jsx';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null); // the product being edited, or null
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true); // true until the first load finishes
  const [message, setMessage] = useState(''); // green "Saved" message, or ''

  // Fetch the latest list from the server.
  async function loadProducts() {
    try {
      setProducts(await getProducts());
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Load once when the page first appears.
  useEffect(() => {
    loadProducts();
  }, []);

  // Called by ProductForm. If this throws, the form shows the error message.
  async function handleSave(data) {
    setMessage('');
    if (editing) {
      await updateProduct(editing.id, data);
      setEditing(null);
      setMessage(`Saved changes to "${data.name}".`);
    } else {
      await createProduct(data);
      setMessage(`Added "${data.name}".`);
    }
    await loadProducts();
  }

  async function handleDelete(product) {
    if (!window.confirm(`Delete "${product.name}"? Past sales will keep their records.`)) return;
    setMessage('');
    try {
      await deleteProduct(product.id);
      if (editing?.id === product.id) setEditing(null);
      setMessage(`Deleted "${product.name}".`);
      await loadProducts();
    } catch (err) {
      setError(err.message);
    }
  }

  function startEditing(product) {
    setMessage(''); // an old "Saved" message would be confusing while editing
    setEditing(product);
  }

  // Worked out from state on every render (no extra state needed).
  const visibleProducts = filterProducts(products, search);
  const lowStockCount = products.filter(isLowStock).length;

  return (
    <section>
      {/*
        "key" makes React create a fresh form whenever we switch between
        adding and editing (or edit a different product), so the inputs
        start with the right values.
      */}
      <ProductForm
        key={editing ? editing.id : 'new'}
        product={editing}
        onSave={handleSave}
        onCancel={() => setEditing(null)}
      />

      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}

      {lowStockCount > 0 && (
        <p className="warning">
          ⚠ {lowStockCount} {lowStockCount === 1 ? 'product is' : 'products are'} low on stock (
          {LOW_STOCK_THRESHOLD} or fewer left).
        </p>
      )}

      <input
        type="search"
        className="search"
        placeholder="Search products…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <table className="card table">
        <thead>
          <tr>
            <th>Name</th>
            <th className="num">Price</th>
            <th className="num">Stock</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {visibleProducts.map((product) => (
            <tr
              key={product.id}
              className={[
                editing?.id === product.id ? 'selected' : '',
                isLowStock(product) ? 'low-stock' : '',
              ].join(' ')}
            >
              <td>
                {product.name}
                {isLowStock(product) && <span className="badge">Low stock</span>}
              </td>
              <td className="num">{formatCents(product.price_cents)}</td>
              <td className="num">{product.stock}</td>
              <td className="actions">
                <button onClick={() => startEditing(product)}>Edit</button>
                <button className="danger" onClick={() => handleDelete(product)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
          {visibleProducts.length === 0 && (
            <tr>
              <td colSpan="4" className="muted">
                {loading
                  ? 'Loading products…'
                  : products.length === 0
                    ? 'No products yet. Add one above.'
                    : `No products match "${search}".`}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
