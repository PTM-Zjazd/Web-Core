# Kontrakt API – etap 2, wersja 2 (wspólny dla frontu i backendu)

Zastępuje `kontrakt-api-etap-2.md` w całości (stary plik zostaje tylko jako historia). Skopiuj ten plik do `Web-Core/schema/api.md` (repo publiczne – tu nie ma sekretów). Każdą zmianę kontraktu robi się najpierw tutaj, potem w obu repozytoriach. Pola formularzy (zgłoszenie, faktura, dodatki, referat, propozycja sesji) opisuje `schema/pola.json`; ten plik opisuje akcje.

## Co się zmieniło względem wersji 1
- **Rejestracja i logowanie to dwie osobne ścieżki.** Rejestracja: pełny formularz → kod z e-maila → zapis i od razu zalogowanie. Logowanie: tylko dla adresów, które mają zgłoszenie.
- **Nic nie trafia do Arkusza przed wpisaniem kodu.** Do czasu potwierdzenia dane formularza są tylko w przeglądarce. Serwer dostaje je razem z kodem, w jednym żądaniu. W `Tokeny` nie ma adresu e-mail, tylko jego HMAC.
- Nie ma kont bez zgłoszenia ani statusów `konto` i `szkic`. Wiersz w `Uczestnicy` powstaje od razu ze statusem `zgloszony`.
- Nowe akcje: `rejestracja_kod`, `rejestracja_zakoncz`, `logowanie_kod`, `logowanie_zakoncz`. Usunięte: `kod_wyslij`, `kod_sprawdz`, `wyslij_zgloszenie`.
- Nowe kody błędów: `juz_zarejestrowany`, `nieznany_adres`, `przed_terminem`.
- Rejestracja otwiera się **przed** terminem propozycji sesji (`rejestracja_od` < `sesje`). Propozycje sesji zgłasza się w panelu, tak jak w wersji 1.

## Transport (bez zmian)
- Jedno wdrożenie web app Apps Script, adres w zmiennej repo `API_URL` (nie sekret). Wykonanie jako właściciel, dostęp `ANYONE_ANONYMOUS`, zawsze wdrożenie wersjonowane.
- Żądanie: `fetch(API_URL, {method: "POST", body: JSON.stringify(cialo), headers: {"Content-Type": "text/plain;charset=utf-8"}, redirect: "follow", credentials: "omit"})`. `text/plain`, żeby nie było preflightu.
- Ciało zawsze: `{"akcja": "...", "wersja": <SCHEMA.wersja>, ...}`. Akcje wymagające logowania mają też `"sesja": "<token sesji>"`. Token **nigdy** w adresie URL.
- Odpowiedź zawsze JSON: `{"ok": true, "dane": {...}}` albo `{"ok": false, "blad": "<kod>", "komunikat": "<tekst dla człowieka, opcjonalny>", "dane": {...}}`.
- Błąd sieci lub CORS front traktuje jak „spróbuj ponownie”: 3 ponowienia po 1, 2 i 4 s, potem komunikat. Ponowienie `rejestracja_zakoncz` jest bezpieczne (patrz „Podwójne wysłanie”).

## Kody błędów
| kod | znaczenie | co robi front |
|---|---|---|
| `zle_dane` | walidacja nie przeszła: `dane.pola` (`{klucz: komunikat}`) albo błąd kodu: `dane.pozostalo_prob` / `dane.kod_niewazny: true` | błędy przy polach albo przy polu kodu |
| `juz_zarejestrowany` | adres ma już zgłoszenie (tylko akcje rejestracji) | komunikat przy polu e-mail z linkiem do `/panel/`; formularz zostaje wypełniony |
| `nieznany_adres` | adresu nie ma w `Uczestnicy` (tylko `logowanie_kod`) | komunikat z linkiem do `/rejestracja/` |
| `przed_terminem` | rejestracja jeszcze nie otwarta; `dane.od` (ISO) | formularz widoczny, wysłanie zablokowane z datą |
| `po_terminie` | termin minął (z `Ustawienia`) | pola tylko do odczytu, przy rejestracji komunikat o zamknięciu |
| `limit` | przekroczony limit kodów lub zapisów; `dane.za_sekund` | „spróbuj za N min” |
| `brak_sesji` / `sesja_wygasla` | brak albo nieważny token | czyści token, prowadzi do `/panel/` (logowanie) |
| `brak_uprawnien` | akcja nie dla tej osoby lub roli | komunikat |
| `konflikt` | rekord zmienił się od odczytu (`zmieniono`) | odświeża dane, prosi o ponowienie zmian |
| `panel_wylaczony` | `Ustawienia.tryb = tally` | link do formularza zapasowego i e-mail komitetu |
| `stara_wersja` | `wersja` z żądania ≠ `SCHEMA.wersja` | „Odśwież stronę” (szkic formularza zostaje w przeglądarce) |
| `blad_serwera` | wyjątek | komunikat ogólny, ponowienie |

## Rejestracja (bez logowania)

### `rejestracja_kod`
- Wejście: `email` (front: `trim`, małe litery), `pulapka` (ukryte pole, musi być puste), `czas_ms` (od wczytania formularza, min. 3000). **Bez danych formularza** – front sprawdza je wcześniej wspólnym walidatorem z `schema/pola.json`.
- Kolejność sprawdzeń: format adresu (`zle_dane`) → `tryb` (`panel_wylaczony`) → terminy (`przed_terminem` / `po_terminie`) → adres w `Uczestnicy` (`juz_zarejestrowany`) → limity (`limit`).
- Skutek: 6-cyfrowy kod na e-mail, ważny 20 min, 5 prób; nowy kod (ten sam adres, ten sam cel) unieważnia poprzedni. W `Tokeny` jeden wiersz: `hash_email`, `cel = rejestracja`, `hash_kodu`, `utworzono`, `wygasa`, `proby`, `uzyty`, `uczestnik_id` (puste do udanej rejestracji). **Żadnego adresu ani danych osobowych w Arkuszu.**
- Wyjście: `{wyslano: true, wazny_do (ISO)}`.

### `rejestracja_zakoncz`
- Wejście: `email`, `kod`, `dane` (pola formularza `uczestnik`; opcjonalnie pola `faktura` bez `faktura_zatwierdzam`), `zgody: {lista: bool, komunikaty: bool}`, `urzadzenie` (np. „Chrome, Android”).
- Kolejność:
  1. Kod: zły → `zle_dane` z `pozostalo_prob` (próba się liczy); wygasły, zużyty albo po 5 złych próbach → `zle_dane` z `kod_niewazny: true`.
  2. Walidacja `dane` według schematu: błąd → `zle_dane` z `dane.pola`. **Kod zostaje ważny i próba się nie liczy** – uczestnik poprawia pole i wysyła jeszcze raz.
  3. Pod blokadą: ponowne sprawdzenie, czy adres nie ma zgłoszenia (`juz_zarejestrowany`, kod oznaczony jako zużyty) → nowy wiersz `U0123` w `Uczestnicy` ze statusem `zgloszony`, zgodami, `zgoda_rodo` (wersja klauzuli + data) → kod `uzyty` → sesja logowania.
  4. Po zwolnieniu blokady: potwierdzenie e-mailem (P2: dane zgłoszenia, dane do przelewu, link do panelu; w trybie oszczędnym do `Kolejka`).
- Wyjście: `{sesja, wygasa (ISO), uczestnik_id, tytul_przelewu}`. Front zapisuje sesję i przechodzi do `/panel/`.
- **Podwójne wysłanie** (zerwane połączenie, ponowienie): token po udanej rejestracji dostaje `uczestnik_id`. Jeśli przychodzi ten sam adres i kod pasujący do zużytego tokenu, który w ciągu ostatnich 10 min utworzył zgłoszenie, serwer zwraca ten sam wynik co za pierwszym razem (z nową sesją) i nie wysyła drugiego potwierdzenia. Poza tym oknem – `juz_zarejestrowany`.

## Logowanie (bez logowania)

### `logowanie_kod`
- Wejście: `email`, `pulapka`, `czas_ms`.
- Kolejność: format (`zle_dane`) → `tryb` (`panel_wylaczony`) → adres w `Uczestnicy` (`nieznany_adres`) → limity (`limit`).
- Skutek: kod jak przy rejestracji, `cel = logowanie`.
- Wyjście: `{wyslano: true, wazny_do}`.
- Uwaga: `juz_zarejestrowany` i `nieznany_adres` zdradzają, czy adres ma zgłoszenie. To świadoma decyzja (czytelność dla uczestników). Ograniczają to limity niżej.

### `logowanie_zakoncz`
- Wejście: `email`, `kod`, `urzadzenie`.
- Wyjście: `{sesja, wygasa (ISO)}`. Błędy kodu jak w `rejestracja_zakoncz`, krok 1.

### Limity kodów (obie ścieżki razem, liczone po `hash_email`)
3 kody na adres na godzinę, 6 na dobę; globalnie 200 na godzinę; kody nie wychodzą, gdy zapas maili spadnie poniżej `rezerwa_kody`. Sesja: 30 dni bez przedłużania, najwyżej 5 na osobę.

## Pozostałe akcje bez logowania (bez zmian)
- `zdrowie` → `{tryb: "panel"|"tally", oszczedny: bool, wersja}`.
- `build` (tylko Actions, `sekret`) → `{publikacja, sesje, uczestnicy, terminy, wersja}`; `uczestnicy` – tylko `status = zgloszony` i `zgoda_lista = TAK`, pola `imie`, `nazwisko`, `afiliacja`. Build porównuje `terminy` z kolekcją `wazne-daty` **i przerywa się, gdy `rejestracja_od` nie jest wcześniejsza niż `sesje`**.

## Akcje z logowaniem (`sesja` w ciele)

### `stan`
- Wyjście: `{email, imie, status: "zgloszony"|"wycofany", kroki: {zgloszenie: "gotowe", referaty: <liczba zgłoszonych>, propozycje: <liczba>, oplata: "oczekuje"|"oplacono"|"nie_dotyczy"}, nastepny_krok: {tekst, termin (ISO|null), link}, role: ["organizator"]?, terminy: {rejestracja_od, sesje, abstrakty, oplata_nizsza, koniec}, oszczedny: bool}`.
- `nastepny_krok` liczy serwer (czysta funkcja z testami), np. „Opłata do 30 czerwca”, „Dodaj referat do 15 maja”, „Wszystko gotowe – do zobaczenia w Gdańsku”. Propozycja sesji nie jest krokiem obowiązkowym: panel pokazuje ją osobno do terminu `sesje`.

### `moje_dane` / `zapisz_dane`
- `moje_dane` → `{dane: {<klucz>: <wartość>}, zgody: {lista, komunikaty}, zmieniono}` – pola `uczestnik`, `faktura`, `dodatki`; `email` tylko do odczytu.
- `zapisz_dane` – `{dane, zmieniono}` → `{zmieniono}`. Pełna walidacja przy każdym zapisie (nie ma już szkicu zgłoszenia). Do terminu `koniec`; później `po_terminie`. Pola faktury blokują się po `faktura_zatwierdzam` i wystawieniu (komitet).

### `moje_wystapienia` / `zapisz_wystapienie` / `wycofaj_wystapienie` / `sesje_lista` (bez zmian)
- `moje_wystapienia` → `[{id, tytul, autorzy: [{imie, nazwisko, afiliacja, kolejnosc}], sesja_id, msc: ["35K57"], abstrakt_tex, email_w_abstrakcie, status: "szkic"|"zgloszone"|"przyjete"|"do_poprawy"|"odrzucone"|"wycofane", zmieniono}]`.
- `zapisz_wystapienie` – `{wystapienie}` (bez `id` = nowe) → `{id, zmieniono}`. Limit wystąpień na osobę z `Ustawienia`. Do terminu `abstrakty`.
- `wycofaj_wystapienie` – `{id}` → `{status: "wycofane"}`.
- `sesje_lista` → `[{id, nazwa}]` – zatwierdzone sesje.

### `zaproponuj_sesje` / `moje_propozycje` (bez zmian, tylko dla zarejestrowanych)
- `zaproponuj_sesje` – `{tytul, opis, organizatorzy: [{imie, nazwisko, afiliacja, email}] (1–3, zgłaszający jest jednym z nich), msc: "35", liczba_wystapien}` → `{id}`. Tylko do terminu `sesje`. Potwierdzenie e-mailem (P2); współorganizatorzy dostają jeden mail z informacją o przetwarzaniu danych.
- `moje_propozycje` → `[{id, tytul, status: "proponowana"|"zatwierdzona"|"odrzucona"}]` – propozycje, w których adres osoby jest wśród organizatorów.

### `zgody` (bez zmian)
- `{lista?: bool, komunikaty?: bool}` → stan obu zgód. Domyślnie obie `false`; ustawiane też w formularzu rejestracji.

### `oplata`
- `{odbiorca, rachunek, tytul, kwota (grosze|null), kategoria, termin, status: "oczekuje"|"oplacono", oplacono_dnia}`. Dostępna od razu po rejestracji (każde konto ma zgłoszenie).

### `komunikaty`, organizator (`moja_sesja`, `ustaw_status`, `ustaw_kolejnosc`), `wyloguj`, `wyloguj_wszedzie` – bez zmian
- Rola `organizator` z `Role`; komitet wpisuje ją po zatwierdzeniu sesji dla adresów organizatorów. Organizator, który jeszcze się nie zarejestrował, widzi swoją sesję po rejestracji.

## Zasady wspólne
- Rola i właściciel rekordu zawsze z Arkusza, nigdy z frontu.
- Każdy zapis ma `zmieniono` z odczytu; serwer odrzuca zapis starszej wersji (`konflikt`).
- Teksty od uczestników front pokazuje tylko przez `textContent`; serwer zapisuje je jako tekst (format `@`, prefiks `'`).
- W `Tokeny` i w `Log` nie ma adresów e-mail ani kodów: tylko `hash_email = HMAC-SHA256(email, PEPPER)` i `hash_kodu = HMAC-SHA256(cel + email + kod, PEPPER)`.
- Wersja kontraktu: `SCHEMA.wersja` rośnie przy każdej zmianie pól lub akcji (ta wersja kontraktu = podbicie wersji).
