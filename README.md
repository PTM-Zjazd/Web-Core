# Web-Core – strona 11. Forum Matematyków Polskich

Kod strony 11. FMP (Gdańsk 2027): Astro, statyczny HTML, hosting na GitHub Pages.
Adres na start: <https://ptm-zjazd.github.io/Web-Core/>.

Projekt ma trzy repozytoria w organizacji `PTM-Zjazd`:

| Repozytorium | Widoczność | Zawartość |
|---|---|---|
| `Web-Core` (to) | publiczne | kod Astro, panel CMS `/admin/`, `schema/pola.json`, build i deploy |
| `Web-Tresci` | publiczne | treści z CMS (Markdown, obrazy), wyzwalacz przebudowy |
| `Web-Backend` | prywatne | Google Apps Script (clasp) |

Redaktorzy mają tokeny tylko do `Web-Tresci`. Nie mogą zmienić kodu strony ani panelu CMS.

## Uruchomienie lokalne

Potrzebne: Node.js 26 (`.nvmrc`) i oba repozytoria obok siebie:

```
PTM Zjazd/
├── Web-Core/      ← to repozytorium
├── Web-Tresci/    ← treści, Astro czyta je z ../Web-Tresci
└── makiety/       ← (opcjonalnie) makieta ze zdjęciami testowymi
```

```sh
npm ci
npm run dev            # http://localhost:4321/Web-Core/ – bez zdjęć (granatowe zaślepki)
npm run dev:zdjecia    # to samo ze zdjęciami testowymi z ../makiety (tylko lokalnie)
```

| Polecenie | Co robi |
|---|---|
| `npm run dev` | serwer deweloperski |
| `npm run dev:zdjecia` | serwer deweloperski ze zdjęciami testowymi (kopiuje je i ustawia `ZDJECIA_TESTOWE=1`) |
| `npm run check` | `astro check`: TypeScript (strict) i schematy treści |
| `npm run check:cms` | `public/admin/config.yml` zgodny ze schematem Sveltia CMS |
| `npm run build` | build do `dist/` (bez zdjęć testowych, tak jak w CI) |
| `npm run build:zdjecia` | build ze zdjęciami testowymi – tylko do lokalnego podglądu, nigdy do wdrożenia |
| `npm run preview` | podgląd zbudowanej strony |
| `npm run zdjecia-testowe` | tylko kopiuje zdjęcia z `../makiety/podglad-telefon/img` (albo `MAKIETA_IMG`) do `public/img/test/` |
| `npm run test:a11y` | pa11y-ci (WCAG 2.1 AA) na stronach z `dist/`, wybrane także w trybie ciemnym (wystąpienia i sesje na próbce przypadków brzegowych); za pierwszym razem `npx puppeteer browsers install chrome` |
| `npm run dane-testowe` | zapisuje dane testowe do `dane/testowe/publikacja.json` (poza gitem) i schemat `schema/publikacja.schema.json`; wypisuje identyfikatory przypadków brzegowych |
| `npm run test:links` | lychee na `dist/` (wymaga [lychee](https://lychee.cli.rs/installation/); bez niego tylko przygotowuje pliki) |

### Parametry adresu do testów

| Parametr | Działanie |
|---|---|
| `?teraz=2027-09-06T11:47` | udaje podaną chwilę w strefie Forum (sama data, np. `?teraz=2027-07-10`, to południe): czerwona linia „teraz” w Programie, trwające bloki i referaty, karta „Teraz” w Na miejscu, „Na miejscu” w menu, a w Rejestracji terminy, zgłaszanie sesji, kolumna opłat „teraz” i stopień zwrotu |
| `?tryb=dark` / `?tryb=light` | tryb ciemny albo jasny tylko dla tej strony, bez zapisu wyboru (podgląd i testy pa11y) |

Przykład: `program/?teraz=2027-09-06T11:47`, `pobyt/na-miejscu/?teraz=2027-09-08T10:42&tryb=dark`,
`rejestracja/?teraz=2027-07-10`.

## Ustawienia: `src/config.ts`

| Stała | Znaczenie |
|---|---|
| `SITE_URL`, `BASE` | adres strony. Przy własnej domenie: `SITE_URL` = domena, `BASE` = `'/'` |
| `API_URL` | adres wdrożenia Apps Script (na razie pusty → dane testowe) |
| `REGISTRATION_TARGET` | `'panel'` albo plan B: `'tally'`, `'fillout'`, `'google-forms'` |
| `REGISTRATION_FORM_URL` | adres formularza planu B |
| `TRESCI_DIR` | katalog treści (`../Web-Tresci`) |
| `INDEKSOWANIE` | `false` dodaje `noindex`; włączyć przy starcie fazy 1 |
| `BANER_TESTOWY` | baner „Strona w budowie – dane testowe” nad nagłówkiem |
| `ZDJECIA_TESTOWE` | `true` pokazuje zdjęcia z `public/img/test/` (zob. niżej); w CI zawsze wyłączone |
| `TERMIN_FORUM` | dni Forum (strefa Europe/Warsaw): kolumny Programu, linia „teraz”, karta Na miejscu |
| `MIEJSCE_OBRAD`, `EMAIL_KONTAKTOWY` | puste → strona pisze „podamy wkrótce” |
| `ZIARNO_DANYCH_TESTOWYCH` | ziarno generatora danych testowych |

## Struktura

```
src/
  config.ts            ustawienia (wyżej)
  zdjecia.ts           pliki zdjęć, kadry nagłówków podstron i kafelków, przełącznik zdjęć testowych
  i18n/pl.ts           wszystkie napisy interfejsu
  i18n/index.ts        t() i sciezka() – adresy z BASE i językiem
  nawigacja.ts         działy menu, kolor działu strony (<body data-dzial>) i linki stopki
  content.config.ts    kolekcje treści (zod): strony, wazne-daty, oplaty, komitety, partnerzy,
                       poprzednie-fora, nagrody, prelegenci
  layouts/Baza.astro   szkielet HTML: nagłówek, kolor działu, stopka
  components/          nagłówek z menu i znakami UG/PTM, stopka, nagłówek podstrony (zdjęcie w dwóch
                       kolorach działu), oś czasu, panel (Arkusz), komitet, portret (zdjęcie albo
                       rysowany portret testowy); program/ – szczegóły referatu, źródła bloków, abstrakt
  data/publikacja.ts   schemat migawki „Publikacja” (zod) – kontrakt z backendem
  data/zrodlo.ts       skąd program: dane testowe albo backend (API_URL)
  data/widoki.ts       bloki równoległe, bloki sesji, wpisy kalendarza dnia, oś godzin
  data/tresci.ts       treści z Web-Tresci (terminy, opłaty, komitety, partnerzy, poprzednie Fora…)
  data/goscie.ts       prelegenci plenarni i laureaci z CMS połączeni z wykładami w programie
  data/uczestnicy.ts   publiczna lista uczestników (jedno miejsce do podmiany źródła w etapie 2)
  lib/                 daty (strefa Europe/Warsaw), LaTeX → KaTeX, pliki .ics, odmiana, wyszukiwanie,
                       działy MSC, prefiks BASE dla linków z Markdownu (rehype-baza)
  scripts/             skrypty przeglądarki (menu, panel, Program, sesja, Mój plan, filtr list,
                       Rejestracja, Na miejscu); żadnych inline
  styles/tokens.css    kolory (jasny i ciemny), czcionki, wymiary – tu podmieniamy wygląd
  pages/               strony; admin/index.astro to panel Sveltia CMS
public/admin/config.yml  konfiguracja Sveltia CMS
public/tryb.js           tryb jasny/ciemny przed pierwszym malowaniem (plik, nie inline)
schema/pola.json         schemat pól formularzy (zob. schema/README.md)
schema/publikacja.schema.json  JSON Schema migawki „Publikacja” (generowany: npm run dane-testowe)
scripts/                 testy a11y i linków, generator danych testowych, kopiowanie zdjęć testowych
```

## Program i dane testowe

Program, sesje, sale i wydarzenia przychodzą z jednej migawki „Publikacja”
(schemat: `src/data/publikacja.ts`, JSON Schema: `schema/publikacja.schema.json`).

- `API_URL` puste → deterministyczny generator `scripts/dane-testowe/` (ziarno `ZIARNO_DANYCH_TESTOWYCH`)
  liczy dane przy każdym buildzie. Nic z tego nie trafia do gita. Na stronie wisi baner
  „Strona w budowie – dane testowe”. Wszystko jest zmyślone i tak nazwane: „Prelegent testowy 12”,
  „Uczelnia testowa 3”, „Sesja testowa 5”, „Temat testowy 41” itd.
- `API_URL` ustawione → build pobiera `GET API_URL?akcja=publikacja`. Migawka niezgodna ze schematem
  zatrzymuje build.
- Skala danych testowych (jak w makiecie v3): 5 dni, 7 sal (aula na parterze, sale 1–3 na 1. piętrze,
  4–6 na 2. piętrze), 12 sesji `sesja-testowa-1…12` (12. – edukacyjna, MSC 97), 368 wystąpień
  (5 wykładów plenarnych, 4 wykłady laureatów we wtorek o 17:00, 359 referatów), 23 wydarzenia
  (otwarcie, przerwy, obiady, sesje plakatowe, wydarzenia towarzyszące, zamknięcie), 64 uczestników.
- Przypadki brzegowe (identyfikatory wypisuje `npm run dane-testowe`): błąd w LaTeX-u (`w002`),
  długi tytuł (`w007`), długie nazwisko (`w003`), 6 współautorów (`w004`), odwołany (`w017`),
  zmiana sali (`w049`), sesja edukacyjna (`sesja-testowa-12`).

Wzory LaTeX w abstraktach renderuje KaTeX przy buildzie (HTML + MathML). Na stronie nie ma
JavaScriptu KaTeX-a. Błędny wzór pokazuje się jako kod źródłowy z oznaczeniem błędu, reszta abstraktu
renderuje się normalnie.

### Jak działa Program

- **Program** (`/program/`): kalendarz dnia z osią 9–21. Na telefonie dni przewija się palcem
  (scroll-snap) albo strzałkami ‹ › w przyklejonym nagłówku dnia; na komputerze (od 900 px) pięć kolumn.
  Blok sesji równoległych otwiera panel (na telefonie od dołu, na komputerze z prawej, 420 px)
  z listą sesji w tym bloku. W dniu Forum czerwona linia „teraz”, w trwającym bloku „Teraz: …”.
- **Strona sesji** (`/program/sesje/sesja-testowa-1/`): organizatorzy z portretami, bloki tej sesji („Blok 2 z 6 · wtorek, 10:30–12:30”),
  przesuwane palcem, strzałkami albo klawiaturą; referat otwiera panel ze szczegółami i abstraktem.
- **Panel** to natywny `<dialog>`. Jego treść jest już w HTML strony (ukryte sekcje), skrypt ją tylko
  kopiuje. Bez JavaScriptu link bloku prowadzi do tej sekcji, a link referatu do strony
  `/program/wystapienia/w001/`, więc wszystko działa bez panelu.
- **Mój plan**: wybór w `localStorage`, przenoszenie linkiem, eksport `.ics`. Nic nie trafia na serwer.

Układ kalendarza używa zmiennych CSS w atrybutach `style` (`--od`, `--dl`). Przyszła polityka CSP
będzie potrzebowała `style-src 'self' 'unsafe-inline'` (skrypty zostają `script-src 'self'`).

## Zdjęcia testowe

Zdjęcia z makiety nie mają sprawdzonych licencji. Leżą tylko lokalnie w `public/img/test/`
(katalog w `.gitignore`) i nigdy nie trafiają do repozytorium ani na stronę.

- Bez zdjęć (domyślnie, zawsze w CI): granatowe zaślepki z podpisem „zdjęcie”.
- Ze zdjęciami: `npm run dev:zdjecia` albo `npm run build:zdjecia && npm run preview`. Skrypt
  `scripts/zdjecia-testowe.mjs` kopiuje pliki z `../makiety/podglad-telefon/img` (inny katalog:
  zmienna `MAKIETA_IMG`) i odmawia działania w CI.
- Workflow ma krok „Bez zdjęć testowych”: przerywa build, jeśli w repozytorium jest `public/img/test/`
  albo w `dist/` jest katalog `img/test/` lub odwołanie do niego.
- Przed buildem do wdrożenia upewnij się, że `ZDJECIA_TESTOWE` w `src/config.ts` jest `false`.

Docelowe zdjęcia (z licencją i autorem) wejdą w to samo miejsce: `src/zdjecia.ts` opisuje pliki i kadry.

## Treści i CMS

- Panel: `/admin/` (Sveltia CMS). Skrypt z npm (`@sveltia/cms`), wersja przypięta w `package-lock.json`,
  budowany razem ze stroną, bez CDN.
- Backend GitHub wskazuje `PTM-Zjazd/Web-Tresci`. Logowanie tylko tokenem (fine-grained PAT), bez OAuth.
  Editorial Workflow wyłączony: zapis od razu trafia na `main` w `Web-Tresci`.
- Pola w `public/admin/config.yml` muszą odpowiadać schematom w `src/content.config.ts`.
  Wpis niezgodny ze schematem zatrzymuje build, a na stronie zostaje poprzednia wersja.
- Markdown z CMS jest renderowany przez unified z `rehype-sanitize`. Surowy HTML, skrypty, atrybuty
  `on*` i linki `javascript:` są usuwane. Uwaga: domyślny silnik Markdown w Astro 7 (Sätteri) przepuszcza
  surowy HTML, dlatego `astro.config.ts` ustawia `markdown.processor: unified(...)`.

## Język angielski (później)

Polskie adresy są bez prefiksu. Flaga EN w nagłówku prowadzi na razie do zaślepki `/en/`.
Żeby dodać angielski:

1. W `astro.config.ts` dopisz `'en'` do `i18n.locales`.
2. W `src/i18n/index.ts` dopisz `'en'` do typu `Jezyk` i dodaj `src/i18n/en.ts` z typem `Napisy`.
3. Dodaj strony w `src/pages/en/`. Linki zawsze przez `sciezka(strona, jezyk)`.

## CI i wdrożenie

`.github/workflows/strona.yml` uruchamia się po pushu (każda gałąź), przez `workflow_dispatch`
(ręcznie albo z `Web-Tresci` po zmianie treści) i nocnym cronem (02:17 UTC).

Kroki: `npm ci` → `astro check` → schemat CMS → build → bez zdjęć testowych → lychee → pa11y-ci →
artefakt Pages → wdrożenie.
Treści: build gałęzi pobiera `Web-Tresci` z gałęzi o tej samej nazwie, jeśli istnieje (np. `etap-1`),
w przeciwnym razie z `main`.
Wdrożenie tylko z `main`. Strona trafia do Pages jako artefakt (`upload-pages-artifact` +
`deploy-pages`), bez gałęzi `gh-pages`, więc zbudowane pliki nie lądują w historii gita.
Akcje są przypięte do SHA commitów.

## Czego nigdy nie commitujemy

- **Danych uczestników**, także testowych ani „przykładowych”: imion, nazwisk, e-maili, afiliacji
  osób, eksportów z Arkusza (`*.csv`, `*.xlsx`, katalog `dane/`).
- **Zdjęć testowych** z makiety (`public/img/test/`): bez licencji, tylko lokalnie.
- **Tokenów i haseł**: PAT, tokeny clasp (`.clasprc.json`), pliki `.env*`.
- **Sekretów i kluczy** w kodzie. Sekrety CI trzymamy w GitHub Secrets, sekrety backendu w Script Properties.
- **Adresów wdrożeń z kluczami** (np. URL Apps Script z tokenem w parametrze).

`.gitignore` blokuje typowe przypadki, ale nie zastępuje uwagi. Jeśli sekret trafi do repozytorium,
unieważnij go od razu: usunięcie commita nie wystarcza, bo repozytorium jest publiczne.

Prywatność: strona nie ma analityki, osadzonych YouTube ani Map Google, a czcionki leżą w repozytorium
(nigdy Google Fonts). Dlatego nie potrzebuje banera cookies. Każda nowa usługa zewnętrzna wymaga
sprawdzenia, czy to się nie zmienia.

## Ustawienia do włączenia ręcznie

Repozytorium `Web-Core`:

- [ ] **Pages**: Settings → Pages → Source: **GitHub Actions**.
- [ ] **Środowisko `github-pages`** (powstaje przy pierwszym wdrożeniu): Settings → Environments →
      Deployment branches: tylko `main`.
- [ ] **Ochrona `main`** (Settings → Rules → New branch ruleset, cel: `main`): zablokuj usuwanie
      i force push, wymagaj statusu **Budowa i testy** przed scaleniem. Przy kilku programistach
      dodaj wymóg pull requesta z przeglądem.
- [ ] **Bezpieczeństwo** (Settings → Advanced Security): Dependabot alerts, secret scanning
      i push protection.

Organizacja `PTM-Zjazd` (Settings):

- [ ] **Member privileges**: Base permissions = *No permission*. Tworzenie repozytoriów
      i stron Pages tylko dla właścicieli. Wyłącz forkowanie prywatnych repozytoriów.
- [ ] **Authentication security**: wymagaj 2FA.
- [ ] **Personal access tokens**: zezwól na fine-grained z wymogiem zatwierdzenia, zablokuj tokeny classic.
- [ ] **Actions → General**: domyślne uprawnienia `GITHUB_TOKEN` tylko do odczytu. Opcjonalnie dozwolone
      tylko akcje GitHuba i `lycheeverse/lychee-action`.
- [ ] **Zespoły**: „Redakcja” z uprawnieniem *Write* tylko do `Web-Tresci`; programiści do `Web-Core`
      i `Web-Backend`.

Ustawienia `Web-Tresci` i `Web-Backend` opisują ich README.
