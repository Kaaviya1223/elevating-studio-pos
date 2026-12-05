// Shows one sale as a receipt.
// Everything shown comes from the saved sale (copied name and price),
// so a receipt never changes when products are edited or deleted later.
//
// Props:
//   sale    - { id, total_cents, created_at, items: [...] } from the server
//   onClose - called when the button at the bottom is clicked
//   closeLabel - text for that button (e.g. "New sale")

import { formatCents } from '../money.js';
import { formatDateTime } from '../dates.js';

export default function Receipt({ sale, onClose, closeLabel = 'Close' }) {
  return (
    <div className="card receipt">
      <h2>Receipt</h2>
      <p className="muted">
        Sale #{sale.id} · {formatDateTime(sale.created_at)}
      </p>

      <table className="receipt-lines">
        <tbody>
          {sale.items.map((item) => (
            <tr key={item.id}>
              <td>
                {item.quantity} × {item.product_name}
                <div className="muted small">{formatCents(item.unit_price_cents)} each</div>
              </td>
              <td className="num">{formatCents(item.line_total_cents)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th>Total</th>
            <th className="num">{formatCents(sale.total_cents)}</th>
          </tr>
        </tfoot>
      </table>

      <button className="primary" onClick={onClose}>
        {closeLabel}
      </button>
    </div>
  );
}
