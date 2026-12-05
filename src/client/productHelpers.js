// Small helpers shared by the Sell and Products pages.

// Products with this many or fewer left in stock are highlighted as "low stock".
// Change this one number to change the warning everywhere.
export const LOW_STOCK_THRESHOLD = 5;

export function isLowStock(product) {
  return product.stock <= LOW_STOCK_THRESHOLD;
}

// Returns only the products whose name contains the search text.
// Ignores upper/lower case and extra spaces. An empty search returns everything.
export function filterProducts(products, search) {
  const text = search.trim().toLowerCase();
  if (!text) return products;
  return products.filter((product) => product.name.toLowerCase().includes(text));
}
