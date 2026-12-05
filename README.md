# Café POS

A simple Point of Sale (POS) web app for a small café. Staff can manage products, sell items from a cart with a receipt, and look back at past sales.

React (Vite) frontend, Node.js + Express backend, SQLite database (better-sqlite3).

![Sell page: product tiles on the left, cart on the right](docs/screenshot-sell.png)

---

## 1. Tools used

| Tool | How it was used |
|---|---|
| **Claude Code** (AI assistant, Anthropic) | Planned the app and wrote the code in six stages. I reviewed, tested and committed each stage myself before the next one started. |
| **Claude** (claude.ai chat, Anthropic) | Used to plan the approach, write prompts for Claude Code, review each stage's report, and troubleshoot Git, Codespaces and Node version problems. |
| **GitHub Codespaces** | Cloud development environment where the app was built, run and tested. |
| **Node.js** | Runs the backend server and the npm scripts. Tested on Node 18 and Node 24. |
| **Express** | Web server: serves the JSON API under `/api` and the built React app. |
| **SQLite (better-sqlite3)** | Database stored in a single file (`database/pos.db`). better-sqlite3 runs queries and the checkout transaction. |
| **React** | Builds the user interface (Sell, Products and Sales pages). |
| **Vite** | Builds the React code into plain HTML/CSS/JS in `dist/`, which Express serves. |

No UI libraries, no TypeScript, and no other runtime packages are used.

---

## 2. How to run

**Requirement:** Node.js **18 or newer** (set in `package.json` under `engines`). Check with `node -v`.

```bash
git clone https://github.com/Kaaviya1223/elevating-studio-pos.git
cd elevating-studio-pos
npm install
npm start
```

Then open **http://localhost:3000**. (In GitHub Codespaces, open port 3000 from the **Ports** tab.)

> **Which Node version?** The app is tested on Node 18 and Node 24. For the fastest install, use **Node 18 (tested) or another LTS version**.
> On Node 24 or newer, better-sqlite3 may compile from source during `npm install` (about 2 minutes), which needs Python and a C++ compiler.
> If the install fails, switch to Node 22 and install again:
>
> ```bash
> nvm install 22
> nvm use 22
> npm install
> ```

What happens:

- `npm install` installs the packages, then runs the `postinstall` script (`vite build`), which builds the React app into `dist/`.
- `npm start` runs `node src/server/index.js`. Express serves the API and the files in `dist/` on port 3000.
- **On the first run the database is created and seeded automatically.** If `database/pos.db` does not exist, it is created, the tables from `database/schema.sql` are made, and the sample products from `database/seed.sql` are added. The terminal shows `Database seeded with sample products.` Sample products are only added when the products table is empty, so restarting never duplicates them.

**Reset the database** (removes all products and sales, and starts again with the sample products):

```bash
# stop the server first (Ctrl+C)
rm database/pos.db
npm start
```

**Other commands and settings:**

- After changing any code in `src/client`, run `npm run build` (then restart `npm start`) to rebuild the frontend.
- The port can be changed with the `PORT` environment variable, e.g. `PORT=4000 npm start`. There are no other settings and no secrets, so there is no `.env` file.
- During `npm install`, better-sqlite3 downloads a ready-made database binary for your system. If none matches, it compiles one instead, which needs Python and a C++ compiler. `package.json` approves this install script (`allowScripts`) so that newer npm versions, which block dependency install scripts by default, still run it.
- `npm audit` reports warnings for Vite 5 and esbuild. They affect Vite's development server only, which this project does not use (it only runs `vite build`). Fixing them needs Vite 7 or newer, which does not support Node 18.

---

## 3. Functions explained

### Server (`src/server`)

| Name | What it does | File |
|---|---|---|
| Database setup (runs when the file is loaded) | Opens `database/pos.db` (creating the file if missing), switches on foreign keys, runs `schema.sql`, and runs `seed.sql` only if there are no products yet. Exports the `db` connection used by the routes. | `src/server/db.js` |
| Server setup | Creates the Express app, reads JSON request bodies, mounts `/api/products` and `/api/sales`, returns a JSON 404 for unknown `/api` URLs, serves the built React app from `dist/`, and has a last error handler that logs the error and replies with a simple message. | `src/server/index.js` |
| `parseId(text)` | Turns the `:id` from a URL into a number. Returns `null` if it is not a positive whole number (e.g. `abc`, `0`, `1.5`). | `src/server/parseId.js` |
| `validateProduct(body)` | Checks product data for add/edit: name is trimmed and must be 1–100 characters; `price_cents` and `stock` must be whole numbers, 0 or more, and at most `MAX_PRICE_CENTS` ($1,000) and `MAX_STOCK` (10,000). This catches typing mistakes and keeps totals exact. Returns `{ product }` or `{ error }`. | `src/server/routes/products.js` |
| `GET /api/products` | Lists all products, sorted by name. | `src/server/routes/products.js` |
| `POST /api/products` | Validates and adds a product. Replies `201` with the saved product, or `400` with an error. | `src/server/routes/products.js` |
| `PUT /api/products/:id` | Validates and updates a product's name, price and stock. `400` for bad data or id, `404` if the product does not exist. | `src/server/routes/products.js` |
| `DELETE /api/products/:id` | Deletes a product. Replies `204`, or `404` if it does not exist. Past sales are kept (see design decisions). | `src/server/routes/products.js` |
| `CheckoutError` | A small error class for expected checkout problems (like not enough stock). It carries the HTTP status to send (409). | `src/server/routes/sales.js` |
| `validateCart(body)` | Checks the cart sent by the browser: `items` must be a non-empty list of `{ productId, quantity }` with whole numbers of 1 or more. Merges repeated products into one line. Ignores any other fields, such as prices. Returns `{ lines }` or `{ error }`. | `src/server/routes/sales.js` |
| `checkout(lines)` | The checkout, run as **one database transaction**. Reads each product from the database, blocks the sale if the product is missing, sold out or has too little stock, works out the total from **database prices**, saves the sale and its items (with a copy of name and price), and reduces the stock. If anything fails, nothing is saved. Returns the new sale id. | `src/server/routes/sales.js` |
| `getSale(id)` | Reads one sale and its items from the database. Returns `null` if it does not exist. Used for the receipt. | `src/server/routes/sales.js` |
| `POST /api/sales` | Checkout route: runs `validateCart` (`400` on bad input), then `checkout` (`409` with a message on stock problems), then replies `201` with the saved sale from `getSale`. | `src/server/routes/sales.js` |
| `GET /api/sales` | Sales history: every sale, newest first, with its total and number of items. | `src/server/routes/sales.js` |
| `GET /api/sales/:id` | One sale with its items, for showing its receipt. `400` for a bad id, `404` if not found. | `src/server/routes/sales.js` |

### Client helpers (`src/client`)

| Name | What it does | File |
|---|---|---|
| `CURRENCY_SYMBOL` | The currency symbol shown everywhere (`$`). Change it in this one place. | `src/client/money.js` |
| `centsToPlain(cents)` | `450` → `"4.50"` (no symbol). Used to fill the price box when editing a product. | `src/client/money.js` |
| `formatCents(cents)` | `450` → `"$4.50"`. Used to show every price and total. | `src/client/money.js` |
| `parseToCents(text)` | `"4.50"` → `450`, `"4"` → `400`. Returns `null` for invalid text such as `abc`, `-1` or `1.234`. Splits the text at the dot instead of multiplying, to avoid floating-point errors. | `src/client/money.js` |
| `LOW_STOCK_THRESHOLD` | The low stock limit (`5`). Change it in this one place. | `src/client/productHelpers.js` |
| `isLowStock(product)` | `true` if the product's stock is at or below `LOW_STOCK_THRESHOLD`. | `src/client/productHelpers.js` |
| `filterProducts(products, search)` | Returns the products whose name contains the search text, ignoring upper/lower case and extra spaces. An empty search returns all products. | `src/client/productHelpers.js` |
| `formatDateTime(sqliteText)` | Turns a time saved by SQLite in UTC (e.g. `2026-12-05 04:01:27`) into the user's local date and time. | `src/client/dates.js` |
| `request(path, options)` | Shared `fetch` wrapper: sends JSON, reads the JSON reply, and throws an `Error` with the server's message if the request failed. | `src/client/api.js` |
| `getProducts`, `createProduct`, `updateProduct`, `deleteProduct` | Call the product API routes. | `src/client/api.js` |
| `checkout(items)` | Sends the cart to `POST /api/sales`, with **only** product ids and quantities. | `src/client/api.js` |
| `getSales`, `getSale(id)` | Load the sales history and one sale. | `src/client/api.js` |

### React components and handlers

| Name | What it does | File |
|---|---|---|
| `App` | Shows the header with the Sell / Products / Sales tabs and the selected page. Holds the **cart** state, so the cart is kept when switching tabs. Shows the number of items in the cart on the Sell tab. | `src/client/App.jsx` |
| `SellPage` | Product tiles (with search and low stock highlight) on the left, the cart and its total on the right. After checkout, shows the receipt. Shows "Loading products…" until the list arrives. Gets `cart` and `setCart` from `App`. | `src/client/pages/SellPage.jsx` |
| `SellPage` → `loadProducts` | Loads products from the server and removes any cart lines whose product has been deleted. | `src/client/pages/SellPage.jsx` |
| `SellPage` → `changeQuantity`, `removeLine`, `quantityInCart` | Add or take away one of a product, remove a line, and count how many of a product are already in the cart (used to stop adding more than the stock). | `src/client/pages/SellPage.jsx` |
| `SellPage` → `handleCheckout` | Sends the cart to the server. On success shows the receipt and empties the cart; on failure shows the server's message. Reloads products either way so stock numbers are fresh. | `src/client/pages/SellPage.jsx` |
| `ProductsPage` | Product form, a green message after a product is added, saved or deleted, low stock warning, search box and product table with Edit and Delete buttons. Shows "Loading products…" until the list arrives. | `src/client/pages/ProductsPage.jsx` |
| `ProductsPage` → `loadProducts`, `handleSave`, `handleDelete`, `startEditing` | Load the list; add or update a product (then reload); delete a product after a confirm box (then reload); open a product in the form for editing. | `src/client/pages/ProductsPage.jsx` |
| `ProductForm` | One form for both adding and editing a product. | `src/client/components/ProductForm.jsx` |
| `ProductForm` → `handleSubmit` | Checks the inputs, converts the price with `parseToCents`, and calls `onSave`. Shows any error, including errors from the server. Clears the form after adding. | `src/client/components/ProductForm.jsx` |
| `SalesPage` | List of past sales (newest first) with a count and grand total. Clicking a sale shows its receipt; "Back to sales" returns to the list. Shows "Loading sales…" until the list arrives. | `src/client/pages/SalesPage.jsx` |
| `SalesPage` → `openSale` | Loads one sale with its items and shows its receipt. | `src/client/pages/SalesPage.jsx` |
| `Receipt` | Shows one saved sale: number, date and time, each line (quantity, name, price each, line total) and the total. Used after checkout and in sales history. Has a Print button that prints only the receipt. | `src/client/components/Receipt.jsx` |

---

## Features

**Products**
- Add, edit and delete products (name, price, stock).
- Input is checked in the browser for quick feedback, and again on the server.
- A short message confirms each add, save and delete.
- Search products by name.
- Low stock warning: products with 5 or fewer in stock are highlighted, and a banner shows how many there are.

**Sell**
- Tap product tiles to add them to the cart; change quantities with − and +, or remove a line.
- You cannot add more of a product than is in stock; sold-out products are disabled.
- The cart shows the total and is kept when switching tabs (it is cleared if the page is reloaded).
- Checkout saves the sale, reduces stock and shows a receipt, which can be printed.
- If stock changed in the meantime, checkout is refused with a clear message, e.g. "Only 1 × Chai Latte left in stock".
- Search products by name; low stock products are highlighted.

**Sales history**
- List of all sales, newest first, with date and time, number of items and total, plus the number of sales and grand total.
- Click a sale to see (and print) its receipt.

**Look**
- Café style with plain CSS: cream background, espresso brown and caramel colours, menu-card product tiles, and a paper-slip receipt.
- Works on narrow (phone) screens.

**Screenshots**

| Products | Sales history | Receipt |
|---|---|---|
| ![Products page with low stock warning](docs/screenshot-products.png) | ![Sales history list](docs/screenshot-sales.png) | ![Receipt opened from sales history](docs/screenshot-receipt.png) |

---

## Project structure

```
elevating-studio-pos/
├── package.json            # scripts: postinstall (build), build, start
├── vite.config.js          # React app is in src/client, built into dist/
├── docs/                   # screenshots used in this README
├── database/
│   ├── schema.sql          # tables: products, sales, sale_items
│   ├── seed.sql            # 8 sample café products
│   └── pos.db              # created on first run (not in git)
└── src/
    ├── server/
    │   ├── index.js        # Express app: API + serves dist/
    │   ├── db.js           # opens the database, creates tables, seeds
    │   ├── parseId.js      # turns a URL id into a number
    │   └── routes/
    │       ├── products.js # /api/products
    │       └── sales.js    # /api/sales (checkout and history)
    └── client/
        ├── index.html
        ├── main.jsx        # React entry point
        ├── App.jsx         # tabs + cart state
        ├── api.js          # calls to the server API
        ├── money.js        # cents <-> text
        ├── productHelpers.js # low stock threshold and search filter
        ├── dates.js        # UTC time -> local time
        ├── styles.css      # plain CSS
        ├── pages/
        │   ├── SellPage.jsx
        │   ├── ProductsPage.jsx
        │   └── SalesPage.jsx
        └── components/
            ├── ProductForm.jsx
            └── Receipt.jsx
```

**Database tables**

- `products`: `id`, `name`, `price_cents`, `stock`
- `sales`: `id`, `total_cents`, `created_at` (UTC)
- `sale_items`: `id`, `sale_id`, `product_id`, `product_name`, `unit_price_cents`, `quantity`, `line_total_cents`

---

## Design decisions

- **Prices are stored as integer cents.** `$4.50` is stored as `450` in the database, the API and React state. Whole numbers avoid floating-point rounding errors (in JavaScript, `0.1 + 0.2` is not exactly `0.3`). Conversion to and from text happens only in `money.js`.
- **Checkout is one database transaction.** `checkout` is wrapped in better-sqlite3's `db.transaction()`. Either everything is saved (the sale, its items and the stock changes) or, if any step fails, nothing is. All stock checks run before anything is written, and the stock update also has `AND stock >= ?` as a second guard, so stock can never go below zero. The database also has `CHECK (stock >= 0)`.
- **Sale items keep a copy of the product name and price.** `sale_items` stores `product_name` and `unit_price_cents` as they were at the time of sale, so old receipts do not change when a product is edited or deleted. When a product is deleted, `product_id` in its old sale items is set to `NULL` (`ON DELETE SET NULL`) and the sale stays in the history.
- **The server ignores prices from the browser.** The browser sends only `{ productId, quantity }`. The server looks up each price in the database and works out the line totals and the total itself. Any `price_cents` or `total_cents` sent by the browser is ignored. The total shown in the cart is for display only.
- **Validation on both sides.** The browser checks input for quick feedback; the server checks it again because requests can be sent without the browser (e.g. with `curl`). The database's `CHECK` constraints are a last line of defence.
- **Kept small on purpose.** Tabs use plain React state instead of a router, search and the low stock check run in the browser on the product list already loaded, and there are no UI libraries.
