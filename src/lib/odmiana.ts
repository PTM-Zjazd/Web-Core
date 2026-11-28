/**
 * Polska odmiana rzeczownika po liczebniku: 1 wystąpienie, 2–4 wystąpienia, 5+ wystąpień
 * (ale 12–14 wystąpień, 22–24 wystąpienia). Formy podajemy jako [1, 2–4, 5+].
 */
export type Formy = readonly string[];

export function forma(n: number, formy: Formy): string {
  const [jeden = '', kilka = '', wiele = ''] = formy;
  if (n === 1) return jeden;
  const jednosci = n % 10;
  const dziesiatki = n % 100;
  if (jednosci >= 2 && jednosci <= 4 && (dziesiatki < 12 || dziesiatki > 14)) return kilka;
  return wiele;
}

/** Liczba z odmienionym rzeczownikiem, np. „3 wystąpienia”. */
export function liczba(n: number, formy: Formy): string {
  return `${n} ${forma(n, formy)}`;
}
