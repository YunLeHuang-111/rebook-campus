/** A user-entered edition is stored as ASCII decimal digits only. */
export function isNumericEdition(value: string): boolean {
  return /^\d+$/.test(value.trim());
}

/** Format the stored edition number for readers. */
export function formatEdition(value: string): string {
  const edition = value.trim();
  return isNumericEdition(edition) ? `第${edition}版` : edition;
}
