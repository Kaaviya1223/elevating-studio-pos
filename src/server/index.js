// Entry point for "npm start".
// Express serves the JSON API under /api and the built React app from /dist.

import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import productsRouter from './routes/products.js';
import salesRouter from './routes/sales.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(here, '..', '..', 'dist');
const PORT = process.env.PORT || 3000;

const app = express();

// Parse JSON request bodies (req.body).
app.use(express.json());

// API routes
app.use('/api/products', productsRouter);
app.use('/api/sales', salesRouter);

// Unknown /api URLs get a JSON 404 instead of the React page.
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// The built React app (created by "npm run build" / postinstall).
app.use(express.static(distDir));

// Last-resort error handler: log the details, send a simple message.
app.use((err, req, res, next) => {
  console.error(err);
  // express.json() sets err.status = 400 for malformed JSON
  const status = err.status || 500;
  res.status(status).json({ error: status === 500 ? 'Something went wrong' : err.message });
});

app.listen(PORT, () => {
  console.log(`Café POS running at http://localhost:${PORT}`);
});
