// Products page: a form at the top (add or edit) and a table of all products.

import { useEffect, useState } from 'react';
import { getProducts, createProduct, updateProduct, deleteProduct } from '../api.js';
import { formatCents } from '../money.js';
import ProductForm from '../components/ProductForm.jsx';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null); // the product being edited, or null
  const [error, setError] = useState('');

  // Fetch the latest list from the server.
  async function loadProducts() {
    try {
      setProducts(await getProducts());
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  // Load once when the page first appears.
  useEffect(() => {
    loadProducts();
  }, []);

  // Called by ProductForm. If this throws, the form shows the error message.
  async function handleSave(data) {
    if (editing) {
      await updateProduct(editing.id, data);
      setEditing(null);
    } else {
      await createProduct(data);
    }
    await loadProducts();
  }

  async function handleDelete(product) {
    if (!window.confirm(`Delete "${product.name}"? Past sales will keep their records.`)) return;
    try {
      await deleteProduct(product.id);
      if (editing?.id === product.id) setEditing(null);
      await loadProducts();
    } catch (err) {
      setError(err.message);
    }
  }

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

      {error && <p className="error">{error}</p>}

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
          {products.map((product) => (
            <tr key={product.id} className={editing?.id === product.id ? 'selected' : ''}>
              <td>{product.name}</td>
              <td className="num">{formatCents(product.price_cents)}</td>
              <td className="num">{product.stock}</td>
              <td className="actions">
                <button onClick={() => setEditing(product)}>Edit</button>
                <button className="danger" onClick={() => handleDelete(product)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
          {products.length === 0 && (
            <tr>
              <td colSpan="4" className="muted">
                No products yet. Add one above.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
