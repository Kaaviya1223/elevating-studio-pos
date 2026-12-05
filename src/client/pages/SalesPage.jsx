// Sales history page: a list of past sales, newest first.
// Clicking a sale loads it from the server and shows its receipt.

import { useEffect, useState } from 'react';
import { getSales, getSale } from '../api.js';
import { formatCents } from '../money.js';
import { formatDateTime } from '../dates.js';
import Receipt from '../components/Receipt.jsx';

export default function SalesPage() {
  const [sales, setSales] = useState([]);
  const [selected, setSelected] = useState(null); // the full sale being viewed, or null
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true); // true until the list has loaded

  // Load the list once when the page opens.
  useEffect(() => {
    getSales()
      .then(setSales)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // The list only has totals, so fetch the full sale (with its items) on click.
  async function openSale(id) {
    try {
      setError('');
      setSelected(await getSale(id));
    } catch (err) {
      setError(err.message);
    }
  }

  // Showing one receipt: the list is hidden until "Back to sales" is clicked.
  if (selected) {
    return (
      <section className="narrow">
        <Receipt sale={selected} onClose={() => setSelected(null)} closeLabel="Back to sales" />
      </section>
    );
  }

  // Grand total of all sales, shown above the list.
  const revenue = sales.reduce((sum, sale) => sum + sale.total_cents, 0);

  return (
    <section>
      <p className="muted">
        {loading
          ? 'Loading sales…'
          : `${sales.length} ${sales.length === 1 ? 'sale' : 'sales'} · ${formatCents(revenue)} in total`}
      </p>

      {error && <p className="error">{error}</p>}

      <table className="card table">
        <thead>
          <tr>
            <th>Sale</th>
            <th>Date and time</th>
            <th className="num">Items</th>
            <th className="num">Total</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {sales.map((sale) => (
            // The whole row is clickable. The button inside is there so it is
            // obvious the row can be clicked (and it works with the keyboard).
            <tr key={sale.id} className="clickable" onClick={() => openSale(sale.id)}>
              <td>#{sale.id}</td>
              <td>{formatDateTime(sale.created_at)}</td>
              <td className="num">{sale.item_count}</td>
              <td className="num">{formatCents(sale.total_cents)}</td>
              <td className="actions">
                <button>View receipt</button>
              </td>
            </tr>
          ))}
          {!loading && sales.length === 0 && (
            <tr>
              <td colSpan="5" className="muted">
                No sales yet. Make one on the Sell tab.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
