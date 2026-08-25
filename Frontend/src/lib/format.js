export function formatPrice(price) {
  const value = Number(price)
  return `Rs ${Number.isFinite(value) ? value.toLocaleString('en-PK') : price}`
}
