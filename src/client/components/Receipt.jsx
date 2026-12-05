// Shows one sale as a receipt.
// Everything shown comes from the saved sale (copied name and price),
// so a receipt never changes when products are edited or deleted later.
//
// Props:
//   sale    - { id, total_cents, created_at, items: [...] } from the server
//   onClose - called when the main button at the bottom is clicked
//   closeLabel - text for that button (e.g. "New sale")
// There is also a Print button that prints just the receipt.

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

      <p className="receipt-thanks">Thank you for visiting!</p>

      <div className="receipt-actions">
        <button className="primary" onClick={onClose}>
          {closeLabel}
        </button>
        {/* Opens the browser's print dialog. CSS (@media print) prints only the receipt. */}
        <button onClick={() => window.print()}>Print</button>
      </div>
    </div>
  );
}
