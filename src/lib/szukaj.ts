/** Tekst do wyszukiwania: małe litery, bez polskich znaków i akcentów („Łódź” → „lodz”). */
export function normalizuj(tekst: string): string {
  return tekst
    .toLocaleLowerCase('pl')
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\s+/g, ' ');
}
