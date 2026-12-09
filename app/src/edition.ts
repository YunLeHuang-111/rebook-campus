/** A user-entered edition is stored as ASCII decimal digits only. */
export function isNumericEdition(value: string): boolean {
  return /^\d+$/.test(value.trim());
}

/** Format a stored edition number for readers with spaces around the number. */
export function formatEdition(value: string): string {
  const edition = value.trim();
  return isNumericEdition(edition) ? `\u7b2c ${edition} \u7248` : edition;
}
