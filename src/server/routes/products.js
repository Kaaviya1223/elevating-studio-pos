// Product routes: /api/products
//   GET    /api/products      -> list all products
//   POST   /api/products      -> add a product
//   PUT    /api/products/:id  -> edit a product
//   DELETE /api/products/:id  -> delete a product

import { Router } from 'express';
import db from '../db.js';
import parseId from '../parseId.js';

const router = Router();

// Upper limits for a product, realistic for a café.
// 1. They catch typing mistakes (e.g. 4500 instead of 45.00).
// 2. They keep every total far below the largest whole number JavaScript can
//    store exactly (about 9 quadrillion), so money always stays exact integer
//    cents. The biggest possible sale line (10,000 × $1,000) is 1,000,000,000 cents.
const MAX_PRICE_CENTS = 100_000; // $1,000.00
const MAX_STOCK = 10_000;

// Checks the request body for add/edit.
// Returns { product } when valid, or { error } with a message for the user.
// The browser converts "4.50" to 450 before sending, so here price_cents
// must already be a whole number of cents.
function validateProduct(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const { price_cents, stock } = body;

  if (!name) {
    return { error: 'Name is required' };
  }
  if (name.length > 100) {
    return { error: 'Name must be 100 characters or fewer' };
  }
  if (!Number.isSafeInteger(price_cents) || price_cents < 0) {
    return { error: 'Price must be a whole number of cents, 0 or more' };
  }
  if (price_cents > MAX_PRICE_CENTS) {
    return { error: `Price must be ${MAX_PRICE_CENTS / 100} or less` };
  }
  if (!Number.isSafeInteger(stock) || stock < 0) {
    return { error: 'Stock must be a whole number, 0 or more' };
  }
  if (stock > MAX_STOCK) {
    return { error: `Stock must be ${MAX_STOCK} or less` };
  }
  return { product: { name, price_cents, stock } };
}

const findProduct = db.prepare('SELECT id, name, price_cents, stock FROM products WHERE id = ?');

// GET /api/products -> all products, sorted by name
router.get('/', (req, res) => {
  const products = db
    .prepare('SELECT id, name, price_cents, stock FROM products ORDER BY name')
    .all();
  res.json(products);
});

// POST /api/products -> create a product, reply with the saved product
router.post('/', (req, res) => {
  const { product, error } = validateProduct(req.body);
  if (error) return res.status(400).json({ error });

  const result = db
    .prepare('INSERT INTO products (name, price_cents, stock) VALUES (?, ?, ?)')
    .run(product.name, product.price_cents, product.stock);

  res.status(201).json(findProduct.get(result.lastInsertRowid));
});

// PUT /api/products/:id -> replace name, price and stock
router.put('/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid product id' });

  const { product, error } = validateProduct(req.body);
  if (error) return res.status(400).json({ error });

  const result = db
    .prepare('UPDATE products SET name = ?, price_cents = ?, stock = ? WHERE id = ?')
    .run(product.name, product.price_cents, product.stock, id);

  // "changes" is how many rows were updated: 0 means no product with that id.
  if (result.changes === 0) return res.status(404).json({ error: 'Product not found' });

  res.json(findProduct.get(id));
});

// DELETE /api/products/:id
// Past sales are NOT affected: sale_items keep their own copy of the name and price,
// and their product_id is set to NULL by the database (ON DELETE SET NULL).
router.delete('/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid product id' });

  const result = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (result.changes === 0) return res.status(404).json({ error: 'Product not found' });

  res.status(204).end(); // 204 = success, nothing to send back
});

export default router;
