# Kontrakt API – wersja 3 (wspólny dla frontu i backendu)

Wersja 3 = **wersja 2 (`kontrakt-api-etap-2-v2.md`) + zmiany poniżej**. Tam, gdzie ten plik mówi coś innego, obowiązuje ten plik; wszystko, czego tu nie ma, zostaje jak w v2 (transport, kody błędów, kody e-mailowe, sesje, limity, organizator, komunikaty, `konflikt`/`zmieniono`). Skopiuj oba pliki do `Web-Core/schema/` i do `Web-Backend/docs/`. `SCHEMA.wersja` = 3.

Wspólne dane testowe: **`dane-testowe.json`** (w paczce makiety). Wyciągnięte z makiety: 64 uczestników, 12 sesji, 204 referaty (5 plenarnych, 4 laureatów, 3 edukacyjne, 192 w sesjach), każdy z plikiem PDF abstraktu (`w1–w22.pdf` albo `ogolny.pdf`). Front używa ich jako fixtures, backend wpisuje je do Arkusza funkcją `seed()`. Nie zmieniaj ich po jednej stronie – zmiana tylko tutaj i w obu repo.

## 1. Formularz rejestracji (`schema/pola.json`, grupa `uczestnik`)
| klucz | typ | wymagane | uwagi |
|---|---|---|---|
| `imie`, `nazwisko` | tekst ≤ 80 | tak | |
| `afiliacja` | tekst ≤ 200 | nie | puste = „bez afiliacji” |
| `stopien` | tekst ≤ 40 | nie | stopień/tytuł |
| `email` | e-mail | tak | trim, małe litery |
| `kategoria` | `I` \| `II` \| `III` | tak | kategoria opłaty |
| `faktura` | bool | tak | gdy `true`, wymagane `faktura_nabywca` (≤ 200), `faktura_nip` (≤ 20), `faktura_adres` (≤ 300) |
| `przyjazd`, `wyjazd` | data `RRRR-MM-DD` | tak | w zakresie `Ustawienia.pobyt_od`…`pobyt_do`, `wyjazd ≥ przyjazd` |
| `wymogi_zywieniowe` | tekst ≤ 300 | nie | usuwany po Forum (pkt 6) |
| `uwagi` | tekst ≤ 1000 | nie | |
| `jezyk` | `pl` \| `en` | tak | ustawia front (wersja strony); język e-maili |

**Usunięte względem v2:** grupa `dodatki` (dni udziału, wydarzenia, osoba towarzysząca), zgody w formularzu, akceptacja regulaminu, oświadczenia, „kto płaci”, `faktura_zatwierdzam`.

## 2. Rejestracja i zgody
- `rejestracja_zakoncz`: wejście `email`, `kod`, `dane` (pola z pkt 1), `urzadzenie`. **Bez `zgody`.** W `Uczestnicy` zapisz `informacja_rodo` = wersja klauzuli + data (formularz ma tylko zdanie informacyjne z linkiem do polityki prywatności).
- Zgody `lista` i `komunikaty` są domyślnie `false` i ustawia się je **tylko w panelu** (akcja `zgody`, bez zmian).
- Potwierdzenia i kody w języku `jezyk` (szablony PL i EN). Dla `logowanie_kod` język z wiersza `Uczestnicy`.

## 3. Referat i abstrakt w PDF
- `moje_wystapienia` → `[{id, tytul, autorzy: [{imie, nazwisko, afiliacja, kolejnosc}], sesja_id, msc: ["35K57"], abstrakt: {nazwa, rozmiar, wgrano} | null, status, zmieniono}]`. **Bez `abstrakt_tex` i `email_w_abstrakcie`.**
- `zapisz_wystapienie` – `{wystapienie: {id?, tytul, autorzy, sesja_id, msc}}` → `{id, zmieniono}`.
- **`wgraj_abstrakt`** – `{id, nazwa, pdf_base64}` → `{abstrakt: {nazwa, rozmiar, wgrano}, zmieniono}`.
  - Serwer sprawdza: właściciel, termin `abstrakty`, rozmiar ≤ 2 MB po dekodowaniu, nagłówek `%PDF-`, liczba stron = 1 (liczenie `/Type /Page` – gdy niepewne, przyjmij i zapisz `strony = ?` do sprawdzenia przez komitet). Błąd → `zle_dane` z `dane.pola.abstrakt`.
  - Plik w prywatnym folderze Dysku (`Script Properties: ABSTRAKTY_FOLDER_ID`) jako `W0123.pdf`; nowy plik zastępuje stary. W Arkuszu tylko `plik_id`, `nazwa`, `rozmiar`, `wgrano`.
- **`moj_abstrakt`** – `{id}` → `{nazwa, pdf_base64}` (podgląd w panelu).
- **`usun_abstrakt`** – `{id}` → `{abstrakt: null}`.
- Wystąpienie bez PDF ma status `szkic`; `zgloszone` dopiero z PDF.

## 4. Eksport dla strony (`build`, tylko GitHub Actions z `sekret`)
- `build` → `{wersja, wygenerowano, terminy, uczestnicy, sesje, referaty}` w **kształcie `dane-testowe.json`**, ale tylko z polami publicznymi:
  - `uczestnicy`: `[{imie, nazwisko, afiliacja}]` – tylko `status = zgloszony` i `zgoda_lista = TAK`;
  - `sesje`: `[{id, nazwa, sala, organizator, edukacyjna, bloki: [{dzien, od, do}]}]` – tylko zatwierdzone;
  - `referaty`: `[{id, typ, tytul, prelegent, prelegent_id, afiliacja, msc, sesja_id, dzien, od, do, sala, pdf}]` – tylko `przyjete` i z ustalonym terminem; `pdf` = `W0123.pdf` albo `null`.
- **`build_pdf`** – `{sekret, id}` → `{pdf_base64}`. Workflow pobiera PDF-y przyjętych referatów do `dist/abstrakty/` przy buildzie. **PDF-y nigdy nie trafiają do gita.**
- Front ładuje dane jedną funkcją (`src/lib/dane.ts`): bez `API_URL` – z `src/data/test/dane-testowe.json`, z `API_URL` i `BUILD_SECRET` w Actions – z `build`. Nic więcej się nie zmienia.

## 5. Ustawienia (nowe klucze)
`pobyt_od`, `pobyt_do` (zakres dat przyjazdu i wyjazdu), `limit_abstrakt_mb` (2), `usun_wymogi_po_dniach` (7).

## 6. Wymogi żywieniowe
Komitet dostaje zestawienie bez nazwisk (funkcja `wyzywienie()` w menu Arkusza: rodzaj wymogu → liczba osób, po dniach pobytu). Nocny wyzwalacz czyści kolumnę `wymogi_zywieniowe` po `koniec + usun_wymogi_po_dniach`.

## 7. Nowe kody błędów
Brak. `wgraj_abstrakt` używa `zle_dane`, `po_terminie`, `brak_uprawnien`, `limit` (najwyżej 10 wgrań na osobę na godzinę).
