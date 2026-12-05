-- Sample products. Only loaded when the products table is empty (see src/server/db.js).
-- Prices are in cents: 450 = $4.50.

INSERT INTO products (name, price_cents, stock) VALUES
  ('Flat White',        450, 50),
  ('Cappuccino',        450, 50),
  ('Long Black',        400, 50),
  ('Chai Latte',        500, 30),
  ('Croissant',         550, 12),
  ('Banana Bread',      600,  8),
  ('Blueberry Muffin',  500,  4),
  ('Ham & Cheese Toastie', 1200, 10);
