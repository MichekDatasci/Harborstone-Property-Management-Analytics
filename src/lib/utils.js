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

export const generatePropertyCode = () => {
  const cryptoApi = globalThis.crypto;
  let value;

  if (typeof cryptoApi?.randomUUID === "function") {
    value = cryptoApi.randomUUID().slice(0, 8);
  } else if (typeof cryptoApi?.getRandomValues === "function") {
    const randomValues = cryptoApi.getRandomValues(new Uint32Array(1));
    value = randomValues[0].toString(16).padStart(8, "0");
  } else {
    value = Math.floor(Math.random() * 0x100000000)
      .toString(16)
      .padStart(8, "0");
  }

  return `HS-${value.toUpperCase()}`;
};