export const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export const formatKes = (amount) => {
  return `KES ${Number(amount || 0).toLocaleString()}`;
};