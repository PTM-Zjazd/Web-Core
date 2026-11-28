/**
 * Adres e-mail: te same reguły co w Apps Script (Web-Backend/src/czyste/Tekst.js). Osobny plik, żeby
 * skrypt logowania nie ciągnął całego schematu pól (src/lib/walidacja.ts go re-eksportuje).
 */
const EMAIL =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

/** Front: trim i małe litery (kontrakt, kod_wyslij). */
export const normalizujEmail = (s: unknown): string => String(s ?? '').trim().toLowerCase();

export function poprawnyEmail(s: string): boolean {
  if (typeof s !== 'string' || s.length > 254) return false;
  const at = s.lastIndexOf('@');
  if (at < 1 || at > 64) return false;
  if (s.includes('..')) return false;
  return EMAIL.test(s);
}
