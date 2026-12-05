// One form used for both "Add product" and "Edit product".
//
// Props:
//   product  - the product being edited, or null when adding a new one
//   onSave   - async function({ name, price_cents, stock }); may throw an Error
//   onCancel - called when the user cancels editing (only shown in edit mode)

import { useState } from 'react';
import { centsToPlain, parseToCents, CURRENCY_SYMBOL } from '../money.js';

export default function ProductForm({ product, onSave, onCancel }) {
  const isEditing = product !== null;

  // Inputs hold text exactly as typed; we convert and check it on submit.
  const [name, setName] = useState(isEditing ? product.name : '');
  const [price, setPrice] = useState(isEditing ? centsToPlain(product.price_cents) : '');
  const [stock, setStock] = useState(isEditing ? String(product.stock) : '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser from reloading the page

    // Quick checks in the browser for fast feedback.
    // The server checks again, because the browser can't be trusted.
    const priceCents = parseToCents(price);
    if (!name.trim()) return setError('Name is required');
    if (priceCents === null) return setError('Price must be a number like 4.50');
    if (!/^\d+$/.test(stock.trim())) return setError('Stock must be a whole number, 0 or more');

    setError('');
    setSaving(true);
    try {
      await onSave({ name: name.trim(), price_cents: priceCents, stock: Number(stock) });
      if (!isEditing) {
        // Clear the form so the next product can be added straight away.
        setName('');
        setPrice('');
        setStock('');
      }
    } catch (err) {
      setError(err.message); // e.g. a message from the server
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card product-form" onSubmit={handleSubmit}>
      <h2>{isEditing ? `Edit "${product.name}"` : 'Add product'}</h2>

      <div className="form-row">
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
        </label>
        <label>
          Price ({CURRENCY_SYMBOL})
          <input
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            inputMode="decimal"
            placeholder="4.50"
          />
        </label>
        <label>
          Stock
          <input
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            inputMode="numeric"
            placeholder="10"
          />
        </label>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="form-actions">
        <button type="submit" className="primary" disabled={saving}>
          {isEditing ? 'Save changes' : 'Add product'}
        </button>
        {isEditing && (
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
