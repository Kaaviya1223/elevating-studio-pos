// Small helpers for talking to the Express API.
// Every function returns the parsed JSON, or throws an Error whose message
// is the server's error text (e.g. "Name is required") so the UI can show it.

async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json' },
  });

  // 204 No Content (e.g. after a delete) has no body to read.
  // If the body is not valid JSON, treat it as empty instead of crashing.
  const data = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }
  return data;
}

// ----- Products -----

export function getProducts() {
  return request('/api/products');
}

export function createProduct(product) {
  return request('/api/products', { method: 'POST', body: JSON.stringify(product) });
}

export function updateProduct(id, product) {
  return request(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(product) });
}

export function deleteProduct(id) {
  return request(`/api/products/${id}`, { method: 'DELETE' });
}

// ----- Sales -----

// items: [{ productId, quantity }]. Only ids and quantities are sent;
// the server looks up the real prices itself.
export function checkout(items) {
  return request('/api/sales', { method: 'POST', body: JSON.stringify({ items }) });
}

export function getSales() {
  return request('/api/sales');
}

export function getSale(id) {
  return request(`/api/sales/${id}`);
}
