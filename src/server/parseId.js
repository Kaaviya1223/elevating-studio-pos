// Turns the ":id" part of a URL (always text) into a number.
// Returns null if it is not a positive whole number, e.g. "abc", "0", "-1", "1.5".
// Shared by the product and sales routes.
export default function parseId(text) {
  const id = Number(text);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
