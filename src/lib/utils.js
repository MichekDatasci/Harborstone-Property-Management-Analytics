export const formatKes = (amount) => {
  return `KES ${Number(amount || 0).toLocaleString()}`;
};