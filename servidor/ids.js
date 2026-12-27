// Números de héroe que llegan en la dirección: enteros, sin repetir y pocos.
export const leeIds = (t, n = 5) => [...new Set(String(t || "").split(",").map(Number).filter(x => Number.isInteger(x) && x > 0 && x < 1000))].slice(0, n);
