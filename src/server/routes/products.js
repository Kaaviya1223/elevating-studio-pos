// Product routes: /api/products
// Stage 1: list only. Add, edit and delete come in Stage 2.

import { Router } from 'express';
import db from '../db.js';

const router = Router();

// GET /api/products -> all products, sorted by name
router.get('/', (req, res) => {
  const products = db
    .prepare('SELECT id, name, price_cents, stock FROM products ORDER BY name')
    .all();
  res.json(products);
});

export default router;
