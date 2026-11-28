# Kontrakt API – etap 2 (wspólny dla frontu i backendu)

Jedno źródło prawdy o tym, jak strona (`Web-Core`) rozmawia z Apps Script (`Web-Backend`). Skopiuj ten plik do `Web-Core/schema/api.md` (repo publiczne – tu nie ma sekretów). Każdą zmianę kontraktu robi się najpierw tutaj, potem w obu repozytoriach. Pola formularzy (zgłoszenie, faktura, dodatki, referat, propozycja sesji) opisuje `schema/pola.json`; ten plik opisuje akcje.

## Transport
- Jedno wdrożenie web app Apps Script, adres w zmiennej repo `API_URL` (nie sekret). Wykonanie jako właściciel, dostęp `ANYONE_ANONYMOUS`, zawsze wdrożenie wersjonowane.
- Żądanie: `fetch(API_URL, {method: "POST", body: JSON.stringify(cialo), headers: {"Content-Type": "text/plain;charset=utf-8"}, redirect: "follow", credentials: "omit"})`. `text/plain`, żeby nie było preflightu.
- Ciało zawsze: `{"akcja": "...", "wersja": <SCHEMA.wersja>, ...}`. Akcje wymagające logowania mają też `"sesja": "<token sesji>"`. Token **nigdy** w adresie URL.
- Odpowiedź zawsze JSON: `{"ok": true, "dane": {...}}` albo `{"ok": false, "blad": "<kod>", "komunikat": "<tekst dla człowieka, opcjonalny>"}`.
- Błąd sieci lub CORS front traktuje jak „spróbuj ponownie”: 3 ponowienia po 1, 2 i 4 s, potem komunikat.

## Kody błędów
| kod | znaczenie | co robi front |
|---|---|---|
| `zle_dane` | walidacja na serwerze nie przeszła (szczegóły w `dane.pola`: `{klucz: komunikat}`) | pokazuje błędy przy polach |
| `limit` | przekroczony limit (kody, zapisy) | komunikat „spróbuj za chwilę” z `dane.za_sekund` |
| `brak_sesji` / `sesja_wygasla` | brak albo nieważny token | czyści token, prowadzi do logowania |
| `brak_uprawnien` | akcja nie dla tej osoby lub roli | komunikat |
| `konflikt` | rekord zmienił się od odczytu (`zmieniono`) | odświeża dane, prosi o ponowienie zmian |
| `po_terminie` | termin minął (z `Ustawienia`) | pola tylko do odczytu |
| `panel_wylaczony` | `Ustawienia.tryb = tally` | pokazuje link do formularza zapasowego i e-mail komitetu |
| `stara_wersja` | `wersja` z żądania ≠ `SCHEMA.wersja` | „Odśwież stronę” |
| `blad_serwera` | wyjątek | komunikat ogólny, ponowienie |

## Akcje bez logowania
### `kod_wyslij`
- Wejście: `email` (front: `trim`, małe litery), `pulapka` (ukryte pole, musi być puste), `czas_ms` (od wczytania formularza, min. 3000).
- Wyjście: zawsze `{ok: true}` – ta sama odpowiedź bez względu na to, czy konto istnieje, czy limit zadziałał po cichu. Wyjątki: `zle_dane` (zły format adresu), `panel_wylaczony`.
- Skutek: 6-cyfrowy kod na e-mail, ważny 20 min, 5 prób; nowy kod unieważnia poprzedni.

### `kod_sprawdz`
- Wejście: `email`, `kod`, `urzadzenie` (krótka etykieta z frontu, np. „Chrome, Android”).
- Wyjście: `{sesja, wygasa (ISO), nowe_konto (bool)}`. Konto zakłada się przy pierwszym poprawnym kodzie.
- Błędy: `zle_dane` z `dane.pozostalo_prob` albo `dane.kod_niewazny: true` (wygasł, zużyty, 5 złych prób).

### `zdrowie`
- Wyjście: `{tryb: "panel"|"tally", oszczedny: bool, wersja}`. Bez danych osobowych. Dla monitoringu (cron w Actions).

### `build` (tylko GitHub Actions)
- Wejście: `sekret` (`BUILD_SECRET`).
- Wyjście: `{publikacja: [...], sesje: [{id, nazwa, opis, organizatorzy: [{imie, nazwisko, afiliacja}], msc, sala, dzien, od, do}], uczestnicy: [{imie, nazwisko, afiliacja}], terminy: {...}, wersja}`.
  - `publikacja` – migawka z zakładki `Publikacja` (przyjęte wystąpienia, pola publiczne).
  - `uczestnicy` – tylko `status = zgloszony` i `zgoda_lista = TAK`, tylko te trzy pola, posortowani po nazwisku.
  - `terminy` – z `Ustawienia`; build porównuje je z kolekcją `wazne-daty` i przerywa się przy rozbieżności.

## Akcje z logowaniem (`sesja` w ciele)
### `stan`
- Wyjście: `{email, imie, status: "konto"|"szkic"|"zgloszony"|"wycofany", kroki: {zgloszenie: "brak"|"szkic"|"wyslane", referaty: <liczba zgłoszonych>, oplata: "nie_dotyczy"|"oczekuje"|"oplacono"}, nastepny_krok: {tekst, termin (ISO|null), link}, role: ["organizator"]?, terminy: {sesje, rejestracja_od, abstrakty, oplata_nizsza, koniec}, oszczedny: bool}`.
- `nastepny_krok` liczy serwer, np. „Wyślij zgłoszenie udziału” / „Opłata do 31 lipca” / „Wszystko gotowe – do zobaczenia w Gdańsku”.

### `moje_dane` / `zapisz_dane` / `wyslij_zgloszenie`
- `moje_dane` → `{dane: {<klucz>: <wartość>}, zmieniono}` – pola ze schematu (zgłoszenie, faktura, dodatki), tylko te z `edytuje: uczestnik` lub do odczytu.
- `zapisz_dane` – wejście `{dane, zmieniono}` → `{zmieniono}`. Zapis szkicu, można wiele razy.
- `wyslij_zgloszenie` – wejście `{zmieniono}` → `{status: "zgloszony", tytul_przelewu}`. Pełna walidacja wymaganych pól; od tej chwili osoba jest zarejestrowana. Wysyła potwierdzenie e-mailem (albo kolejkuje w trybie oszczędnym).
- Po terminie `koniec`: zapis → `po_terminie`.

### `moje_wystapienia` / `zapisz_wystapienie` / `wycofaj_wystapienie` / `sesje_lista`
- `moje_wystapienia` → `[{id, tytul, autorzy: [{imie, nazwisko, afiliacja, kolejnosc}], sesja_id, msc: ["35K57"], abstrakt_tex, email_w_abstrakcie, status: "szkic"|"zgloszone"|"przyjete"|"do_poprawy"|"odrzucone"|"wycofane", zmieniono}]`.
- `zapisz_wystapienie` – wejście `{wystapienie}` (bez `id` = nowe) → `{id, zmieniono}`. Limit wystąpień na osobę z `Ustawienia`.
- `wycofaj_wystapienie` – `{id}` → `{status: "wycofane"}`.
- `sesje_lista` → `[{id, nazwa}]` – zatwierdzone sesje do wyboru w formularzu referatu.

### `zaproponuj_sesje` / `moje_propozycje`
- `zaproponuj_sesje` – wejście `{tytul, opis, organizatorzy: [{imie, nazwisko, afiliacja, email}] (1–3, zgłaszający jest jednym z nich), msc: "35", liczba_wystapien}` → `{id}`. Tylko do terminu `sesje`.
- `moje_propozycje` → `[{id, tytul, status: "proponowana"|"zatwierdzona"|"odrzucona"}]`.

### `zgody`
- Wejście (wszystkie opcjonalne): `{lista: bool, komunikaty: bool}` → stan obu zgód. Domyślnie obie `false`. Cofnięcie tak samo proste jak udzielenie.

### `oplata`
- Wyjście: `{odbiorca, rachunek, tytul, kwota (grosze|null), kategoria, termin, status: "oczekuje"|"oplacono", oplacono_dnia}`. Pełny numer rachunku tylko tu, po wysłaniu zgłoszenia; wcześniej `brak_uprawnien`.

### `komunikaty`
- Wyjście: `[{id, data, tytul, tresc}]` – komunikaty wysłane do tej pory (archiwum w panelu; treść jako zwykły tekst).

### Organizator sesji: `moja_sesja` / `ustaw_status` / `ustaw_kolejnosc`
- Tylko dla roli `organizator` z `Role` i tylko jego `sesja_id`.
- `moja_sesja` → `{sesja, wystapienia: [{id, tytul, autorzy, status, kolejnosc, zmieniono}]}`.
- `ustaw_status` – `{id, status, zmieniono}`; `ustaw_kolejnosc` – `{ids: [...]}`.

### `wyloguj` / `wyloguj_wszedzie`
- Usuwa bieżącą sesję albo wszystkie sesje osoby → `{ok: true}`.

## Zasady wspólne
- Rola i właściciel rekordu zawsze z Arkusza, nigdy z frontu.
- Każdy zapis ma `zmieniono` z odczytu; serwer odrzuca zapis starszej wersji (`konflikt`).
- Teksty od uczestników front pokazuje tylko przez `textContent`; serwer zapisuje je jako tekst (format `@`, prefiks `'`).
- Wersja kontraktu: zmienna `SCHEMA.wersja` rośnie przy każdej zmianie pól lub akcji.
