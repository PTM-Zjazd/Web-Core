/**
 * Deterministyczny generator liczb pseudolosowych (mulberry32).
 * To samo ziarno daje zawsze ten sam ciąg – dla rysunków motywów i danych testowych.
 */
export interface Losowe {
  /** Liczba z przedziału [0, 1). */
  (): number;
  /** Liczba całkowita z przedziału [od, do]. */
  calkowita(od: number, doWlacznie: number): number;
  /** Losowy element tablicy. */
  wybierz<T>(tablica: readonly T[]): T;
  /** Kopia tablicy w losowej kolejności. */
  potasuj<T>(tablica: readonly T[]): T[];
}

export function losowe(ziarno: number): Losowe {
  let a = ziarno >>> 0;
  const los = (() => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }) as Losowe;
  los.calkowita = (od, doWlacznie) => od + Math.floor(los() * (doWlacznie - od + 1));
  los.wybierz = (tablica) => {
    if (tablica.length === 0) throw new Error('Pusta tablica');
    return tablica[Math.floor(los() * tablica.length)] as (typeof tablica)[number];
  };
  los.potasuj = (tablica) => {
    const kopia = [...tablica];
    for (let i = kopia.length - 1; i > 0; i--) {
      const j = Math.floor(los() * (i + 1));
      [kopia[i], kopia[j]] = [kopia[j] as (typeof kopia)[number], kopia[i] as (typeof kopia)[number]];
    }
    return kopia;
  };
  return los;
}
