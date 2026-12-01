/** "1." for White's move at index 0, "1..." for Black's move at index 1, and so on. */
export function moveNumber(index: number): string {
  const dots = index % 2 === 1 ? '...' : '.';
  return `${String(Math.floor(index / 2) + 1)}${dots}`;
}

/** Only allow http(s) links from opening files (never javascript: or data: URLs). */
export function isSafeUrl(url: unknown): url is string {
  return typeof url === 'string' && /^https?:\/\//i.test(url);
}
