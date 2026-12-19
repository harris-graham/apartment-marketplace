const formatter = new Intl.NumberFormat("fr-MG", {
  style: "currency",
  currency: "MGA",
  maximumFractionDigits: 0,
});

/** Formats an integer amount of Ariary, e.g. 120000000 -> "120 000 000 Ar". */
export function formatMga(amount: number): string {
  return formatter.format(amount);
}
