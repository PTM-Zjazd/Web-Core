/**
 * Działy Mathematics Subject Classification 2020 (pierwsze dwie cyfry kodu) z polskimi nazwami.
 * Brakujący dział strona pokazuje jako „MSC NN”. Dopisz go tutaj, gdy pojawi się w programie.
 */
const dzialy: Record<string, string> = {
  '00': 'Zagadnienia ogólne',
  '01': 'Historia i biografie',
  '03': 'Logika matematyczna i podstawy',
  '05': 'Kombinatoryka',
  '06': 'Porządki, kraty, uporządkowane struktury algebraiczne',
  '08': 'Ogólne systemy algebraiczne',
  '11': 'Teoria liczb',
  '12': 'Teoria ciał i wielomiany',
  '13': 'Algebra przemienna',
  '14': 'Geometria algebraiczna',
  '15': 'Algebra liniowa i wieloliniowa, teoria macierzy',
  '16': 'Pierścienie i algebry łączne',
  '17': 'Pierścienie i algebry niełączne',
  '18': 'Teoria kategorii, algebra homologiczna',
  '20': 'Teoria grup',
  '22': 'Grupy topologiczne, grupy Liego',
  '26': 'Funkcje rzeczywiste',
  '28': 'Miara i całkowanie',
  '30': 'Funkcje zmiennej zespolonej',
  '31': 'Teoria potencjału',
  '32': 'Wiele zmiennych zespolonych i przestrzenie analityczne',
  '33': 'Funkcje specjalne',
  '34': 'Równania różniczkowe zwyczajne',
  '35': 'Równania różniczkowe cząstkowe',
  '37': 'Układy dynamiczne i teoria ergodyczna',
  '39': 'Równania różnicowe i funkcyjne',
  '40': 'Ciągi, szeregi, sumowalność',
  '41': 'Przybliżenia i rozwinięcia',
  '42': 'Analiza harmoniczna na przestrzeniach euklidesowych',
  '43': 'Abstrakcyjna analiza harmoniczna',
  '44': 'Przekształcenia całkowe, rachunek operatorowy',
  '45': 'Równania całkowe',
  '46': 'Analiza funkcjonalna',
  '47': 'Teoria operatorów',
  '49': 'Rachunek wariacyjny i sterowanie optymalne',
  '51': 'Geometria',
  '52': 'Geometria wypukła i dyskretna',
  '53': 'Geometria różniczkowa',
  '54': 'Topologia ogólna',
  '55': 'Topologia algebraiczna',
  '57': 'Rozmaitości i kompleksy komórkowe',
  '58': 'Analiza globalna, analiza na rozmaitościach',
  '60': 'Teoria prawdopodobieństwa i procesy stochastyczne',
  '62': 'Statystyka',
  '65': 'Analiza numeryczna',
  '68': 'Informatyka',
  '70': 'Mechanika układów cząstek',
  '74': 'Mechanika ciał odkształcalnych',
  '76': 'Mechanika płynów',
  '81': 'Teoria kwantowa',
  '82': 'Mechanika statystyczna',
  '90': 'Badania operacyjne, programowanie matematyczne',
  '91': 'Teoria gier, ekonomia, finanse',
  '92': 'Biologia i inne nauki przyrodnicze',
  '93': 'Teoria sterowania',
  '94': 'Teoria informacji i komunikacji, obwody',
  '97': 'Edukacja matematyczna',
};

/** Dział kodu, np. „35” dla „35J60”. */
export function dzialMsc(kod: string): string {
  return kod.slice(0, 2);
}

export function nazwaDzialuMsc(dzial: string): string {
  return dzialy[dzial] ?? `MSC ${dzial}`;
}
