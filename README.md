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
└── Web-Tresci/    ← treści, Astro czyta je z ../Web-Tresci
```

```sh
npm ci
npm run dev        # http://localhost:4321/Web-Core/
```

| Polecenie | Co robi |
|---|---|
| `npm run dev` | serwer deweloperski |
| `npm run check` | `astro check`: TypeScript (strict) i schematy treści |
| `npm run check:cms` | `public/admin/config.yml` zgodny ze schematem Sveltia CMS |
| `npm run build` | build do `dist/` |
| `npm run preview` | podgląd zbudowanej strony |
| `npm run test:a11y` | pa11y-ci (WCAG 2.1 AA) na stronach z `dist/` (wystąpienia i sesje na próbce przypadków brzegowych); za pierwszym razem `npx puppeteer browsers install chrome` |
| `npm run dane-testowe` | zapisuje dane testowe do `dane/testowe/publikacja.json` (poza gitem) i schemat `schema/publikacja.schema.json`; wypisuje identyfikatory przypadków brzegowych |
| `npm run test:links` | lychee na `dist/` (wymaga [lychee](https://lychee.cli.rs/installation/); bez niego tylko przygotowuje pliki) |

## Ustawienia: `src/config.ts`

| Stała | Znaczenie |
|---|---|
| `SITE_URL`, `BASE` | adres strony. Przy własnej domenie: `SITE_URL` = domena, `BASE` = `'/'` |
| `API_URL` | adres wdrożenia Apps Script (na razie pusty) |
| `REGISTRATION_TARGET` | `'panel'` albo plan B: `'tally'`, `'fillout'`, `'google-forms'` |
| `REGISTRATION_FORM_URL` | adres formularza planu B |
| `FAZA` | 1–4, zmienia przycisk w nagłówku: Ważne daty → Zarejestruj się → Mój panel → Program |
| `TRESCI_DIR` | katalog treści (`../Web-Tresci`) |
| `INDEKSOWANIE` | `false` dodaje `noindex`; włączyć przy starcie fazy 1 |

## Struktura

```
src/
  config.ts            ustawienia (wyżej)
  i18n/pl.ts           wszystkie napisy interfejsu
  i18n/index.ts        t() i sciezka() – adresy z BASE i językiem
  nawigacja.ts         grupy menu i linki stopki
  content.config.ts    kolekcje treści (zod): aktualnosci, strony, wazne-daty, prelegenci, faq
  layouts/             Baza.astro (szkielet HTML), Zaslepka.astro („Treść wkrótce”)
  components/          nagłówek, stopka, motywy (rysunki), program/ (karty wystąpień), tresci/ (CMS)
  data/publikacja.ts   schemat migawki „Publikacja” (zod) – kontrakt z backendem
  data/zrodlo.ts       skąd program: dane testowe albo backend (API_URL)
  data/widoki.ts       układ harmonogramu i kalendarza (bloki, kolumny sal, mapa tygodnia)
  data/tresci.ts       aktualności, terminy, prelegenci z Web-Tresci
  lib/                 daty (strefa Europe/Warsaw), LaTeX → KaTeX, pliki .ics, odmiana liczebników
  scripts/             skrypty przeglądarki (filtry, kalendarz, Mój plan, menu); żadnych inline
  styles/tokens.css    zmienne wyglądu (tu podmieniamy wygląd)
  pages/               strony; admin/index.astro to panel Sveltia CMS
public/admin/config.yml  konfiguracja Sveltia CMS
schema/pola.json         schemat pól formularzy (zob. schema/README.md)
schema/publikacja.schema.json  JSON Schema migawki „Publikacja” (generowany: npm run dane-testowe)
scripts/                 testy a11y i linków, generator danych testowych
```

## Program i dane testowe

Program, sesje, sale, wydarzenia i publiczna lista uczestników przychodzą z jednej migawki
„Publikacja” (schemat: `src/data/publikacja.ts`, JSON Schema: `schema/publikacja.schema.json`).

- `API_URL` puste → deterministyczny generator `scripts/dane-testowe/` (ziarno `ZIARNO_DANYCH_TESTOWYCH`)
  liczy dane przy każdym buildzie. Nic z tego nie trafia do gita. Na stronie wisi baner
  „Strona w budowie – dane testowe”. Wszystkie osoby i uczelnie są zmyślone.
- `API_URL` ustawione → build pobiera `GET API_URL?akcja=publikacja`. Migawka niezgodna ze schematem
  zatrzymuje build.
- Skala danych testowych: 5 dni, 6 sal, 15 sesji (w tym jedna z jednym wystąpieniem), 123 wystąpienia
  (8 plenarnych, 3 laureatów, 92 w sesjach, 20 zgłoszonych), 19 wydarzeń, ok. 250 uczestników,
  z czego ok. 70% zgodziło się na publikację.
- Przypadki brzegowe (identyfikatory wypisuje `npm run dane-testowe`): błąd w LaTeX-u (`w061`),
  długi tytuł (`w001`), długie nazwisko (`w002`), 6 współautorów (`w044`), odwołane (`w086`),
  zmiana sali (`w007`), sesja z jednym wystąpieniem (`s15`).

Wzory LaTeX w abstraktach renderuje KaTeX przy buildzie (HTML + MathML). Na stronie nie ma
JavaScriptu KaTeX-a. Błędny wzór pokazuje się jako kod źródłowy z oznaczeniem błędu, reszta abstraktu
renderuje się normalnie.

Kalendarz do testów: `program/kalendarz/?teraz=2027-09-08T10:42` udaje podaną chwilę w strefie Forum.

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

Polskie adresy są bez prefiksu. Żeby dodać angielski pod `/en/`:

1. W `astro.config.ts` dopisz `'en'` do `i18n.locales`.
2. W `src/i18n/index.ts` dopisz `'en'` do typu `Jezyk` i dodaj `src/i18n/en.ts` z typem `Napisy`.
3. Dodaj strony w `src/pages/en/`. Linki zawsze przez `sciezka(strona, jezyk)`.

## CI i wdrożenie

`.github/workflows/strona.yml` uruchamia się po pushu (każda gałąź), przez `workflow_dispatch`
(ręcznie albo z `Web-Tresci` po zmianie treści) i nocnym cronem (02:17 UTC).

Kroki: `npm ci` → `astro check` → schemat CMS → build → lychee → pa11y-ci → artefakt Pages → wdrożenie.
Treści: build gałęzi pobiera `Web-Tresci` z gałęzi o tej samej nazwie, jeśli istnieje (np. `etap-1`),
w przeciwnym razie z `main`.
Wdrożenie tylko z `main`. Strona trafia do Pages jako artefakt (`upload-pages-artifact` +
`deploy-pages`), bez gałęzi `gh-pages`, więc zbudowane pliki nie lądują w historii gita.
Akcje są przypięte do SHA commitów.

## Czego nigdy nie commitujemy

- **Danych uczestników**, także testowych ani „przykładowych”: imion, nazwisk, e-maili, afiliacji
  osób, eksportów z Arkusza (`*.csv`, `*.xlsx`, katalog `dane/`).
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
