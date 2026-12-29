const QUANTITY = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

export function roundQuantity(quantity: number): number {
  return Math.round(quantity * 100) / 100;
}

export function formatQuantity(quantity: number): string {
  return QUANTITY.format(quantity);
}
