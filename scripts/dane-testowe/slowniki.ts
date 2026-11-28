/**
 * Słowniki danych testowych. Wszystko zmyślone: nazwiska „matematyczne”, uczelnie z wymyślonych miast.
 * Żadnych prawdziwych osób ani adresów e-mail.
 */

export const imionaKobiet = [
  'Anna', 'Maria', 'Zofia', 'Katarzyna', 'Agnieszka', 'Magdalena', 'Joanna', 'Ewa', 'Barbara',
  'Krystyna', 'Małgorzata', 'Aleksandra', 'Natalia', 'Julia', 'Helena', 'Alicja', 'Marta', 'Dorota',
  'Teresa', 'Elżbieta', 'Hanna', 'Weronika', 'Irena', 'Jadwiga',
] as const;

export const imionaMezczyzn = [
  'Jan', 'Piotr', 'Tomasz', 'Paweł', 'Marcin', 'Krzysztof', 'Andrzej', 'Michał', 'Jakub', 'Łukasz',
  'Wojciech', 'Adam', 'Stanisław', 'Grzegorz', 'Mateusz', 'Kamil', 'Bartosz', 'Szymon', 'Rafał',
  'Jerzy', 'Zbigniew', 'Antoni', 'Witold', 'Kacper',
] as const;

/** Nazwiska [męskie, żeńskie]. */
export const nazwiska: readonly (readonly [string, string])[] = [
  ['Całkowy', 'Całkowa'], ['Pochodny', 'Pochodna'], ['Macierzowy', 'Macierzowa'], ['Wektorowy', 'Wektorowa'],
  ['Sinusowy', 'Sinusowa'], ['Cosinusowy', 'Cosinusowa'], ['Tangensowy', 'Tangensowa'],
  ['Logarytmiczny', 'Logarytmiczna'], ['Wykładniczy', 'Wykładnicza'], ['Wielomianowy', 'Wielomianowa'],
  ['Tensorowy', 'Tensorowa'], ['Szeregowy', 'Szeregowa'], ['Ułamkowy', 'Ułamkowa'], ['Grafowy', 'Grafowa'],
  ['Węzłowy', 'Węzłowa'], ['Funktorowy', 'Funktorowa'], ['Iloczynowy', 'Iloczynowa'], ['Ilorazowy', 'Ilorazowa'],
  ['Pierwiastkowy', 'Pierwiastkowa'], ['Cyrklowy', 'Cyrklowa'], ['Liczydłowy', 'Liczydłowa'],
  ['Ekierkowy', 'Ekierkowa'], ['Kątomierzowy', 'Kątomierzowa'], ['Mnożnikowy', 'Mnożnikowa'],
  ['Dzielnikowy', 'Dzielnikowa'], ['Wyznacznikowy', 'Wyznacznikowa'], ['Całkowalny', 'Całkowalna'],
  ['Różniczkowy', 'Różniczkowa'], ['Spektralny', 'Spektralna'], ['Eliptyczny', 'Eliptyczna'],
  ['Hiperboliczny', 'Hiperboliczna'], ['Paraboliczny', 'Paraboliczna'], ['Topologiczny', 'Topologiczna'],
  ['Algebraiczny', 'Algebraiczna'], ['Ortogonalny', 'Ortogonalna'], ['Afiniczny', 'Afiniczna'],
  ['Stochastyczny', 'Stochastyczna'], ['Kombinatoryczny', 'Kombinatoryczna'], ['Homotopijny', 'Homotopijna'],
  ['Metryczny', 'Metryczna'], ['Rzutowy', 'Rzutowa'], ['Skalarny', 'Skalarna'], ['Sferyczny', 'Sferyczna'],
  ['Stożkowy', 'Stożkowa'], ['Dyskretny', 'Dyskretna'], ['Modularny', 'Modularna'], ['Wymierny', 'Wymierna'],
  ['Kwaternionowy', 'Kwaternionowa'], ['Asymptotyczny', 'Asymptotyczna'], ['Wariacyjny', 'Wariacyjna'],
  ['Cyklotomiczny', 'Cyklotomiczna'], ['Fraktalny', 'Fraktalna'], ['Ergodyczny', 'Ergodyczna'],
  ['Simpleksowy', 'Simpleksowa'], ['Kohomologiczny', 'Kohomologiczna'], ['Permutacyjny', 'Permutacyjna'],
];

export const uczelniePolskie = [
  'Uniwersytet w Abakowie',
  'Politechnika Cyrklowa',
  'Uniwersytet Ekierkowy w Kątowie',
  'Akademia Liczydłowa w Rachunkowie',
  'Instytut Matematyczny w Całkowicach',
  'Uniwersytet Pierwiastkowy w Potęgowie',
  'Politechnika Wektorowa w Osiowie',
  'Uniwersytet w Ułamkowie',
  'Akademia Nauk Ścisłych w Sinusowie',
  'Wyższa Szkoła Geometrii w Okręgowie',
  'Uniwersytet Trygonometryczny w Kątnie',
] as const;

export const uczelnieZagraniczne = [
  'University of Abacusville',
  'Université de Compasville',
  'Technische Universität Zirkelstadt',
  'Università di Squadrella',
  'Universidad de Ábaco Alto',
] as const;

export const DLUGA_AFILIACJA =
  'Wydział Matematyki, Informatyki i Mechaniki Teoretycznej Uniwersytetu Ekierkowego w Kątowie Wielkim ' +
  '(Zakład Równań Różniczkowych Cząstkowych i Analizy Nieliniowej)';

export const DLUGIE_NAZWISKO = { imie: 'Maria Magdalena Konstancja', nazwisko: 'Całkowo-Różniczkowa-Wielomianowska' };

export const DLUGI_TYTUL =
  'O istnieniu, jednoznaczności i regularności słabych rozwiązań nieliniowych układów równań ' +
  'eliptyczno-parabolicznych z niejednorodnymi warunkami brzegowymi typu Robina w obszarach o brzegu ' +
  'lipschitzowskim oraz o zastosowaniach tych wyników w modelowaniu przepływu wód gruntowych pod dnem Motławy';

/** Wykłady plenarne: stała lista, ta sama co w Web-Tresci/prelegenci (identyfikatory p1–p8). */
export const plenarne = [
  { imie: 'Anna', nazwisko: 'Całkowa', afiliacja: 'Uniwersytet w Abakowie', tytul: 'Nierówności izoperymetryczne: od Dydony do przestrzeni metrycznych z miarą', msc: ['49Q20', '28A75'] },
  { imie: 'Piotr', nazwisko: 'Pochodny', afiliacja: 'Politechnika Cyrklowa', tytul: 'Pochodne ułamkowe i modele dyfuzji anomalnej', msc: ['26A33', '35R11'] },
  { imie: 'Maria', nazwisko: 'Macierzowa', afiliacja: 'Instytut Matematyczny w Całkowicach', tytul: 'Macierze losowe i uniwersalność rozkładów spektralnych', msc: ['60B20', '15B52'] },
  { imie: 'Jan', nazwisko: 'Wektorowy', afiliacja: 'Université de Compasville', tytul: 'Geometria przestrzeni Banacha a struktura operatorów', msc: ['46B20', '47B01'] },
  { imie: 'Zofia', nazwisko: 'Sinusowa', afiliacja: 'Uniwersytet Ekierkowy w Kątowie', tytul: 'Szeregi Fouriera po stu latach: zbieżność, sumowalność i niespodzianki', msc: ['42A20'] },
  { imie: 'Tomasz', nazwisko: 'Tensorowy', afiliacja: 'Technische Universität Zirkelstadt', tytul: 'Tensory, rangi i złożoność mnożenia macierzy', msc: ['15A69', '68Q17'] },
  { imie: 'Helena', nazwisko: 'Hiperboliczna', afiliacja: 'Uniwersytet Pierwiastkowy w Potęgowie', tytul: 'Rozmaitości hiperboliczne w wymiarze trzy', msc: ['57K32'] },
  { imie: 'Witold', nazwisko: 'Węzłowy', afiliacja: 'University of Abacusville', tytul: 'Niezmienniki węzłów i ich kategoryfikacja', msc: ['57K18'] },
] as const;

/** Wykłady laureatów (identyfikatory l1–l3). */
export const laureaci = [
  { imie: 'Alicja', nazwisko: 'Algebraiczna', afiliacja: 'Università di Squadrella', nagroda: 'Międzynarodowa Nagroda im. Stefana Banacha', tytul: 'Operatory na przestrzeniach Banacha bez bazy bezwarunkowej', msc: ['46B15', '47A15'] },
  { imie: 'Kacper', nazwisko: 'Kombinatoryczny', afiliacja: 'Uniwersytet w Ułamkowie', nagroda: 'Nagroda Główna PTM (kategoria testowa I)', tytul: 'Twierdzenia typu Ramseya dla grafów rzadkich', msc: ['05D10', '05C55'] },
  { imie: 'Ewa', nazwisko: 'Eliptyczna', afiliacja: 'Akademia Liczydłowa w Rachunkowie', nagroda: 'Nagroda Główna PTM (kategoria testowa II)', tytul: 'Krzywe eliptyczne nad ciałami skończonymi i liczby punktów', msc: ['11G20', '14H52'] },
] as const;

export interface Dziedzina {
  tytul: string;
  skrot: string;
  msc: string[];
  /** Dokończenie zdania „Sesja poświęcona …”. */
  opis: string;
  /** Początki tytułów wystąpień. */
  tematy: string[];
  /** Dokończenia tytułów. */
  konteksty: string[];
  /** Zdania abstraktu z wzorami. */
  zdania: string[];
}

export const dziedziny: Dziedzina[] = [
  {
    tytul: 'Równania różniczkowe cząstkowe',
    skrot: 'Równania różniczkowe',
    msc: ['35J60', '35K55'],
    opis: 'nieliniowym równaniom eliptycznym i parabolicznym oraz ich zastosowaniom w fizyce i biologii',
    tematy: ['Regularność rozwiązań', 'Istnienie rozwiązań dodatnich', 'Asymptotyka rozwiązań', 'Zasada maksimum', 'Oszacowania gradientowe'],
    konteksty: ['dla równań eliptycznych z osobliwością', 'dla układów reakcji-dyfuzji', 'w obszarach nieograniczonych', 'dla p-laplasjanu', 'z warunkiem brzegowym Neumanna'],
    zdania: [
      'Niech $\\Omega \\subset \\mathbb{R}^n$ będzie obszarem ograniczonym o gładkim brzegu. Rozważamy zagadnienie $$-\\Delta u + \\lambda u = f \\quad \\text{w } \\Omega, \\qquad u = 0 \\quad \\text{na } \\partial\\Omega.$$',
      'Pokazujemy, że rozwiązanie słabe spełnia oszacowanie $\\|u\\|_{W^{1,2}(\\Omega)} \\le C \\|f\\|_{L^2(\\Omega)}$, gdzie $C$ zależy tylko od $\\Omega$ i $\\lambda$.',
      'Kluczowym krokiem jest nierówność $$\\int_{\\Omega} |\\nabla u|^2 \\, dx \\le C \\int_{\\Omega} f^2 \\, dx.$$',
    ],
  },
  {
    tytul: 'Analiza funkcjonalna i teoria operatorów',
    skrot: 'Analiza funkcjonalna',
    msc: ['46B20', '47A10'],
    opis: 'geometrii przestrzeni Banacha, teorii operatorów i algebrom operatorów',
    tematy: ['Widmo operatorów', 'Własność punktu stałego', 'Operatory zwarte', 'Bazy Schaudera', 'Półgrupy operatorów'],
    konteksty: ['w przestrzeniach Banacha', 'na przestrzeniach Orlicza', 'w algebrach C*', 'w przestrzeniach Hilberta', 'na przestrzeniach funkcji analitycznych'],
    zdania: [
      'Niech $X$ będzie przestrzenią Banacha, a $T \\colon X \\to X$ operatorem ograniczonym.',
      'Badamy widmo $\\sigma(T) = \\{\\lambda \\in \\mathbb{C} : T - \\lambda I \\text{ nie jest odwracalny}\\}$ i jego związek z promieniem spektralnym $r(T) = \\lim_{n\\to\\infty} \\|T^n\\|^{1/n}$.',
      'Dla macierzy $$A = \\begin{pmatrix} 0 & 1 \\\\ -1 & 0 \\end{pmatrix}$$ mamy $\\sigma(A) = \\{i, -i\\}$, co ilustruje rolę ciała liczb zespolonych.',
    ],
  },
  {
    tytul: 'Teoria liczb',
    skrot: 'Teoria liczb',
    msc: ['11N05', '11R04'],
    opis: 'analitycznej i algebraicznej teorii liczb',
    tematy: ['Rozkład liczb pierwszych', 'Sumy charakterów', 'Ciała kwadratowe', 'Funkcje L', 'Równania diofantyczne'],
    konteksty: ['w postępach arytmetycznych', 'i hipoteza Riemanna', 'o małym wyróżniku', 'w krótkich przedziałach', 'nad ciałami liczbowymi'],
    zdania: [
      'Niech $\\pi(x)$ oznacza liczbę liczb pierwszych nie większych od $x$. Wiadomo, że $$\\pi(x) = \\int_2^x \\frac{dt}{\\log t} + O\\!\\left(x e^{-c\\sqrt{\\log x}}\\right).$$',
      'Dla liczby pierwszej $p$ szacujemy sumy $\\sum_{n \\le N} \\left(\\frac{n}{p}\\right)$ i porównujemy je z nierównością Pólyi–Winogradowa.',
      'Pokazujemy, że $\\zeta(s) \\ne 0$ w obszarze $\\sigma > 1 - \\frac{c}{\\log |t|}$ dla $|t| \\ge 2$.',
    ],
  },
  {
    tytul: 'Kombinatoryka i teoria grafów',
    skrot: 'Kombinatoryka',
    msc: ['05C15', '05C80'],
    opis: 'kombinatoryce ekstremalnej, grafom losowym i metodom probabilistycznym',
    tematy: ['Kolorowanie grafów', 'Liczby Ramseya', 'Skojarzenia doskonałe', 'Cykle Hamiltona', 'Grafy ekspandujące'],
    konteksty: ['w grafach losowych', 'o dużym obwodzie', 'w hipergrafach jednostajnych', 'i metoda probabilistyczna', 'w grafach planarnych'],
    zdania: [
      'Dla grafu $G = (V, E)$ oznaczmy przez $\\chi(G)$ jego liczbę chromatyczną.',
      'Pokazujemy, że w grafie losowym $G(n, p)$ z $p = c/n$ zachodzi $\\chi(G) = (1 + o(1)) \\frac{c}{2 \\log c}$ z prawdopodobieństwem dążącym do $1$.',
      'Główna nierówność ma postać $$\\sum_{v \\in V} \\binom{\\deg v}{2} \\le \\binom{|V|}{2}.$$',
    ],
  },
  {
    tytul: 'Probabilistyka i procesy stochastyczne',
    skrot: 'Probabilistyka',
    msc: ['60G51', '60J65'],
    opis: 'procesom stochastycznym, rachunkowi stochastycznemu i ich zastosowaniom',
    tematy: ['Czasy wyjścia', 'Twierdzenia graniczne', 'Wielkie odchylenia', 'Miary niezmiennicze', 'Martyngały'],
    konteksty: ['dla procesów Lévy’ego', 'dla ruchu Browna', 'w środowisku losowym', 'dla błądzeń losowych', 'dla układów cząstek'],
    zdania: [
      'Niech $(X_t)_{t \\ge 0}$ będzie procesem Lévy’ego o trójce charakterystycznej $(b, \\sigma^2, \\nu)$. Wtedy $$\\mathbb{E}\\, e^{i \\xi X_t} = \\exp\\Big(t\\big(i b \\xi - \\tfrac{1}{2}\\sigma^2 \\xi^2 + \\int_{\\mathbb{R}} (e^{i\\xi x} - 1 - i \\xi x \\mathbf{1}_{|x|<1})\\, \\nu(dx)\\big)\\Big).$$',
      'Pokazujemy, że czas wyjścia $\\tau_D = \\inf\\{t > 0 : X_t \\notin D\\}$ ma skończoną wartość oczekiwaną.',
      'Dla ruchu Browna $B_t$ prawdopodobieństwo $\\mathbb{P}(\\sup_{s \\le t} B_s > a) = 2\\,\\mathbb{P}(B_t > a)$ wynika z zasady odbicia.',
    ],
  },
  {
    tytul: 'Topologia i teoria węzłów',
    skrot: 'Topologia',
    msc: ['57K10', '55P10'],
    opis: 'topologii niskowymiarowej, teorii węzłów i teorii homotopii',
    tematy: ['Niezmienniki węzłów', 'Typy homotopijne', 'Rozmaitości trójwymiarowe', 'Grupy warkoczy', 'Homologie Khovanova'],
    konteksty: ['i ich zastosowania', 'w sferze trójwymiarowej', 'a chirurgia Dehna', 'dla splotów alternujących', 'i kategoryfikacja'],
    zdania: [
      'Dla węzła $K \\subset S^3$ rozważamy wielomian Jonesa $V_K(t) \\in \\mathbb{Z}[t^{1/2}, t^{-1/2}]$.',
      'Pokazujemy, że grupa $\\pi_1(S^3 \\setminus K)$ wyznacza węzeł z dokładnością do odbicia lustrzanego w badanej klasie.',
      'Zależność kłębiasta ma postać $t^{-1} V_{L_+}(t) - t\\, V_{L_-}(t) = (t^{1/2} - t^{-1/2})\\, V_{L_0}(t)$.',
    ],
  },
  {
    tytul: 'Geometria algebraiczna',
    skrot: 'Geometria algebraiczna',
    msc: ['14H52', '14J60'],
    opis: 'krzywym i rozmaitościom algebraicznym oraz ich przestrzeniom modułów',
    tematy: ['Punkty wymierne', 'Przestrzenie modułów', 'Wiązki wektorowe', 'Krzywe eliptyczne', 'Rozmaitości abelowe'],
    konteksty: ['nad ciałami skończonymi', 'na powierzchniach K3', 'i hipoteza Bircha–Swinnertona-Dyera', 'na płaszczyźnie rzutowej', 'w charakterystyce dodatniej'],
    zdania: [
      'Niech $E \\colon y^2 = x^3 + ax + b$ będzie krzywą eliptyczną nad ciałem $\\mathbb{F}_q$.',
      'Twierdzenie Hassego daje $|\\#E(\\mathbb{F}_q) - q - 1| \\le 2\\sqrt{q}$; pokazujemy, jak rozkładają się te odchylenia.',
      'Wyróżnik krzywej to $\\Delta = -16(4a^3 + 27b^2)$, a krzywa jest gładka, gdy $\\Delta \\ne 0$.',
    ],
  },
  {
    tytul: 'Układy dynamiczne i teoria ergodyczna',
    skrot: 'Układy dynamiczne',
    msc: ['37A25', '37D20'],
    opis: 'dynamice gładkiej i symbolicznej oraz teorii ergodycznej',
    tematy: ['Entropia topologiczna', 'Mieszanie', 'Atraktory', 'Miary Gibbsa', 'Punkty okresowe'],
    konteksty: ['układów hiperbolicznych', 'dla przekształceń przedziału', 'w dynamice zespolonej', 'dla potoków geodezyjnych', 'przesunięć symbolicznych'],
    zdania: [
      'Niech $T \\colon X \\to X$ zachowuje miarę probabilistyczną $\\mu$. Twierdzenie ergodyczne Birkhoffa mówi, że $$\\lim_{N \\to \\infty} \\frac{1}{N} \\sum_{n=0}^{N-1} f(T^n x) = \\int_X f \\, d\\mu$$ dla $\\mu$-prawie wszystkich $x$.',
      'Pokazujemy, że entropia $h_\\mu(T)$ jest ciągła względem parametru w badanej rodzinie.',
      'Dla odwzorowania logistycznego $f_r(x) = r x (1 - x)$ opisujemy zbiór parametrów $r$ z miarą absolutnie ciągłą.',
    ],
  },
  {
    tytul: 'Analiza numeryczna i obliczenia naukowe',
    skrot: 'Analiza numeryczna',
    msc: ['65M60', '65F10'],
    opis: 'metodom numerycznym dla równań różniczkowych i algebrze liniowej numerycznej',
    tematy: ['Metoda elementów skończonych', 'Metody iteracyjne', 'Stabilność schematów', 'Aproksymacja niskiego rzędu', 'Metody wielosiatkowe'],
    konteksty: ['dla równań falowych', 'dla dużych układów rzadkich', 'z adaptacją siatki', 'na kartach graficznych', 'dla zagadnień odwrotnych'],
    zdania: [
      'Rozważamy metodę elementów skończonych z przestrzenią $V_h \\subset H^1_0(\\Omega)$ wielomianów stopnia $k$.',
      'Dowodzimy oszacowania błędu $\\|u - u_h\\|_{L^2} \\le C h^{k+1} |u|_{H^{k+1}}$.',
      'Dla układu $Ax = b$ z macierzą $$A = \\begin{pmatrix} 4 & -1 & 0 \\\\ -1 & 4 & -1 \\\\ 0 & -1 & 4 \\end{pmatrix}$$ porównujemy metodę gradientów sprzężonych z metodą Jacobiego.',
    ],
  },
  {
    tytul: 'Logika matematyczna i podstawy matematyki',
    skrot: 'Logika',
    msc: ['03E35', '03C64'],
    opis: 'teorii mnogości, teorii modeli i podstawom matematyki',
    tematy: ['Niesprzeczność hipotez', 'Struktury o-minimalne', 'Duże liczby kardynalne', 'Forsing iterowany', 'Teorie rozstrzygalne'],
    konteksty: ['w teorii ZFC', 'nad ciałem liczb rzeczywistych', 'i aksjomaty wymuszania', 'z dodatkowymi aksjomatami', 'w arytmetyce Peana'],
    zdania: [
      'Rozważamy modele teorii $\\mathsf{ZFC}$ uzyskane metodą forsingu.',
      'Pokazujemy niesprzeczność zdania $2^{\\aleph_0} = \\aleph_2$ z dodatkową hipotezą kombinatoryczną.',
      'Struktura $(\\mathbb{R}, <, +, \\cdot, \\exp)$ jest o-minimalna, co pozwala opisać zbiory definiowalne.',
    ],
  },
  {
    tytul: 'Statystyka matematyczna',
    skrot: 'Statystyka',
    msc: ['62F15', '62G05'],
    opis: 'statystyce matematycznej, wnioskowaniu bayesowskiemu i metodom nieparametrycznym',
    tematy: ['Estymatory jądrowe', 'Wnioskowanie bayesowskie', 'Testy permutacyjne', 'Regresja nieparametryczna', 'Selekcja modelu'],
    konteksty: ['w wysokim wymiarze', 'dla danych ocenzurowanych', 'z rozkładem a priori Dirichleta', 'dla szeregów czasowych', 'w małych próbach'],
    zdania: [
      'Niech $X_1, \\dots, X_n$ będą niezależnymi zmiennymi losowymi o gęstości $f_\\theta$.',
      'Estymator największej wiarygodności $\\hat\\theta_n$ spełnia $\\sqrt{n}(\\hat\\theta_n - \\theta) \\xrightarrow{d} \\mathcal{N}(0, I(\\theta)^{-1})$.',
      'Estymator jądrowy ma postać $$\\hat f_h(x) = \\frac{1}{nh} \\sum_{i=1}^{n} K\\!\\left(\\frac{x - X_i}{h}\\right).$$',
    ],
  },
  {
    tytul: 'Optymalizacja i badania operacyjne',
    skrot: 'Optymalizacja',
    msc: ['90C25', '49J40'],
    opis: 'optymalizacji wypukłej, nierównościom wariacyjnym i zastosowaniom w badaniach operacyjnych',
    tematy: ['Metody gradientowe', 'Nierówności wariacyjne', 'Problemy transportowe', 'Programowanie całkowitoliczbowe', 'Dualność'],
    konteksty: ['w optymalizacji wypukłej', 'z ograniczeniami stożkowymi', 'w logistyce miejskiej', 'dla problemów dużej skali', 'w teorii gier'],
    zdania: [
      'Rozważamy zadanie $\\min_{x \\in C} f(x)$, gdzie $f$ jest wypukła i $L$-gładka, a $C \\subset \\mathbb{R}^n$ jest domknięty i wypukły.',
      'Metoda gradientu rzutowanego z krokiem $\\eta \\le 1/L$ daje $$f(x_k) - f^* \\le \\frac{L \\|x_0 - x^*\\|^2}{2k}.$$',
      'Warunki Karusha–Kuhna–Tuckera mają postać $\\nabla f(x^*) + \\sum_i \\lambda_i \\nabla g_i(x^*) = 0$, $\\lambda_i \\ge 0$.',
    ],
  },
  {
    tytul: 'Dydaktyka matematyki',
    skrot: 'Dydaktyka',
    msc: ['97D40'],
    opis: 'nauczaniu matematyki w szkole i na uczelni',
    tematy: ['Odkrywanie wzorów', 'Rozumowanie geometryczne', 'Zadania otwarte', 'Matematyka w grach', 'Błędy uczniowskie'],
    konteksty: ['na lekcjach w szkole podstawowej', 'w liceum', 'na pierwszym roku studiów', 'w kształceniu nauczycieli', 'w zajęciach pozalekcyjnych'],
    zdania: [
      'Opisujemy zajęcia, na których uczniowie samodzielnie odkrywają wzór $1 + 2 + \\dots + n = \\frac{n(n+1)}{2}$.',
      'Pokazujemy, jak zadanie o kafelkowaniu prowadzi do ciągu Fibonacciego $F_{n+2} = F_{n+1} + F_n$.',
      'Zajęcia prowadziliśmy w szkołach w Abakowie i Ułamkowie; uczniowie chętnie pracowali w grupach.',
    ],
  },
  {
    tytul: 'Geometria różniczkowa',
    skrot: 'Geometria różniczkowa',
    msc: ['53C21', '53C44'],
    opis: 'geometrii riemannowskiej i przepływom geometrycznym',
    tematy: ['Przepływ Ricciego', 'Rozmaitości Einsteina', 'Powierzchnie minimalne', 'Krzywizna skalarna', 'Przepływ średniej krzywizny'],
    konteksty: ['na rozmaitościach zwartych', 'w wymiarze cztery', 'i osobliwości', 'z brzegiem', 'o dodatniej krzywiźnie'],
    zdania: [
      'Niech $(M, g)$ będzie zwartą rozmaitością riemannowską wymiaru $n$.',
      'Badamy przepływ Ricciego $\\partial_t g = -2\\,\\mathrm{Ric}(g)$ i klasyfikujemy jego osobliwości typu I.',
      'Krzywizna Gaussa powierzchni spełnia twierdzenie Gaussa–Bonneta $$\\int_M K \\, dA = 2\\pi \\chi(M).$$',
    ],
  },
];

/** Sesja z jednym wystąpieniem (przypadek brzegowy). */
export const dziedzinaHistoria: Dziedzina = {
  tytul: 'Historia matematyki w Gdańsku',
  skrot: 'Historia matematyki',
  msc: ['01A45'],
  opis: 'dziejom matematyki i astronomii w Gdańsku',
  tematy: ['Matematyka i astronomia'],
  konteksty: ['w dawnym Gdańsku'],
  zdania: [
    'Referat przypomina dzieje matematyki i astronomii w Gdańsku od XVII wieku, od obserwacji Heweliusza po pomiary Fahrenheita.',
    'Omawiamy też skalę temperatur, w której woda zamarza w $32\\,^{\\circ}\\mathrm{F}$, a wrze w $212\\,^{\\circ}\\mathrm{F}$, czyli $t_C = \\frac{5}{9}(t_F - 32)$.',
  ],
};

/** Kody MSC wystąpień zgłoszonych spoza sesji (grupy po kilka wystąpień). */
export const grupyZgloszone: { msc: string; dziedzina: number }[] = [
  { msc: '05C10', dziedzina: 3 },
  { msc: '35B40', dziedzina: 0 },
  { msc: '60J65', dziedzina: 4 },
  { msc: '11A41', dziedzina: 2 },
];

/** Zdania ogólne abstraktów (z wzorami w tekście). */
export const zdaniaOgolne = [
  'W referacie przedstawiamy wyniki uzyskane wspólnie z zespołem z naszej uczelni.',
  'Głównym narzędziem są oszacowania a priori oraz argument zwartości.',
  'Pokażemy też, że założenie $p > 1$ jest istotne i nie można go osłabić.',
  'Wynik uogólnia znane twierdzenie dla przypadku $n = 2$ na dowolny wymiar $n \\ge 2$.',
  'Omówimy przykłady pokazujące, że stała w nierówności jest optymalna.',
  'Na zakończenie sformułujemy kilka problemów otwartych, w tym hipotezę dotyczącą przypadku granicznego.',
  'Dowód łączy metody analityczne z prostym, ale pożytecznym argumentem kombinatorycznym.',
  'Część wyników jest nowa nawet w klasycznej sytuacji przestrzeni $\\mathbb{R}^n$ z miarą Lebesgue’a.',
  'Szczególną uwagę poświęcimy zależności stałych od parametrów $\\alpha$ i $\\beta$.',
  'Referat jest przeznaczony dla szerokiego grona słuchaczy; zakładamy jedynie znajomość podstaw analizy.',
  'Zaprezentujemy symulacje numeryczne, które ilustrują zachowanie rozwiązań dla dużych $t$.',
  'Wyniki są częścią rozprawy doktorskiej przygotowywanej w naszym zespole.',
  'Zaskakująco, odpowiedź zależy od parzystości liczby $k$, co wyjaśnimy na prostym przykładzie.',
  'Przy okazji podamy krótki dowód klasycznej tożsamości $$\\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}.$$',
  'Wykorzystamy całkę Gaussa $$\\int_{-\\infty}^{\\infty} e^{-x^2} \\, dx = \\sqrt{\\pi}.$$',
  'Źródłem pomysłu była rozmowa w przerwie kawowej poprzedniego Forum, przy kawie i świeżych drożdżówkach.',
];
