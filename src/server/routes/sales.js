// Sales routes: /api/sales
//   GET  /api/sales     -> sales history (newest first)
//   GET  /api/sales/:id -> one sale with its items (the receipt)
//   POST /api/sales     -> checkout (create a sale)

import { Router } from 'express';
import db from '../db.js';
import parseId from '../parseId.js';

const router = Router();

// An error we expect during checkout (e.g. not enough stock).
// It carries the HTTP status to send back to the browser.
class CheckoutError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// ----- Prepared SQL statements -----

const findProduct = db.prepare('SELECT id, name, price_cents, stock FROM products WHERE id = ?');

const insertSale = db.prepare('INSERT INTO sales (total_cents) VALUES (?)');

const insertSaleItem = db.prepare(`
  INSERT INTO sale_items (sale_id, product_id, product_name, unit_price_cents, quantity, line_total_cents)
  VALUES (?, ?, ?, ?, ?, ?)
`);

// "AND stock >= ?" is a second safety net: the row is only updated
// if there is still enough stock, so stock can never go below zero.
const reduceStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?');

// ----- Helpers -----

// Reads one sale and its items. Returns null if the sale does not exist.
// Used for the receipt after checkout and by GET /api/sales/:id.
function getSale(id) {
  const sale = db.prepare('SELECT id, total_cents, created_at FROM sales WHERE id = ?').get(id);
  if (!sale) return null;

  sale.items = db
    .prepare(`
      SELECT id, product_id, product_name, unit_price_cents, quantity, line_total_cents
      FROM sale_items WHERE sale_id = ? ORDER BY id
    `)
    .all(id);
  return sale;
}

// Checks the cart sent by the browser: { items: [{ productId, quantity }, ...] }
// Any other fields (like a price) are ignored on purpose: prices come from the database.
// Returns { lines } with duplicate products merged, or { error }.
function validateCart(body = {}) {
  const { items } = body;
  if (!Array.isArray(items) || items.length === 0) {
    return { error: 'The cart is empty' };
  }

  const quantities = new Map(); // productId -> total quantity
  for (const item of items) {
    const productId = item?.productId;
    const quantity = item?.quantity;
    if (!Number.isSafeInteger(productId) || productId <= 0) {
      return { error: 'Each item needs a valid productId' };
    }
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      return { error: 'Each quantity must be a whole number, 1 or more' };
    }
    quantities.set(productId, (quantities.get(productId) || 0) + quantity);
  }

  const lines = [...quantities].map(([productId, quantity]) => ({ productId, quantity }));
  return { lines };
}

// The checkout itself. db.transaction() wraps the function so that either
// EVERYTHING inside it is saved, or (if anything throws) NOTHING is saved.
const checkout = db.transaction((lines) => {
  // 1. Look up every product in the database and check stock.
  const pricedLines = lines.map(({ productId, quantity }) => {
    const product = findProduct.get(productId);
    if (!product) {
      throw new CheckoutError(`Product #${productId} no longer exists`, 409);
    }
    if (product.stock === 0) {
      throw new CheckoutError(`${product.name} is sold out`, 409);
    }
    if (quantity > product.stock) {
      throw new CheckoutError(`Only ${product.stock} × ${product.name} left in stock`, 409);
    }
    return {
      product,
      quantity,
      lineTotal: product.price_cents * quantity, // price from the DATABASE
    };
  });

  // 2. Work out the total from those database prices.
  const total = pricedLines.reduce((sum, line) => sum + line.lineTotal, 0);

  // 3. Save the sale, then each line (with a copy of the name and price).
  const saleId = insertSale.run(total).lastInsertRowid;

  for (const { product, quantity, lineTotal } of pricedLines) {
    insertSaleItem.run(saleId, product.id, product.name, product.price_cents, quantity, lineTotal);

    // 4. Reduce the stock. If no row was updated, stock ran out: undo everything.
    const result = reduceStock.run(quantity, product.id, quantity);
    if (result.changes === 0) {
      throw new CheckoutError(`Not enough stock for ${product.name}`, 409);
    }
  }

  return saleId;
});

// ----- Routes -----

// GET /api/sales -> every sale, newest first, with how many items it had.
// LEFT JOIN + GROUP BY: join each sale to its lines, then squash them back
// into one row per sale while adding up the quantities.
router.get('/', (req, res) => {
  const sales = db
    .prepare(`
      SELECT s.id, s.total_cents, s.created_at,
             COALESCE(SUM(si.quantity), 0) AS item_count
      FROM sales s
      LEFT JOIN sale_items si ON si.sale_id = s.id
      GROUP BY s.id
      ORDER BY s.id DESC
    `)
    .all();
  res.json(sales);
});

// GET /api/sales/:id -> one sale with its items, for showing the receipt.
router.get('/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid sale id' });

  const sale = getSale(id);
  if (!sale) return res.status(404).json({ error: 'Sale not found' });

  res.json(sale);
});

// POST /api/sales -> checkout. Replies 201 with the full sale (the receipt).
router.post('/', (req, res) => {
  const { lines, error } = validateCart(req.body);
  if (error) return res.status(400).json({ error });

  try {
    const saleId = checkout(lines);
    res.status(201).json(getSale(saleId));
  } catch (err) {
    if (err instanceof CheckoutError) {
      return res.status(err.status).json({ error: err.message });
    }
    throw err; // unexpected error: let the error handler in index.js deal with it
  }
});

export default router;
