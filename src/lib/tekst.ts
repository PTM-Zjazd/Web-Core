/**
 * Krótka liczba na końcu nazwy nie zostaje sama w nowym wierszu („Uczelnia testowa” / „4”):
 * spacja przed nią staje się nierozdzielająca. Działa też w listach („Osoba testowa 1, Osoba testowa 2”).
 * Tylko do wyświetlania – nie do pól wyszukiwania (data-szukaj).
 */
export const bezSierot = (s: string): string => s.replace(/ (\d{1,3})(?=$|[\s,·)])/g, ' $1');
