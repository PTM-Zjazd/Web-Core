# Schemat pól formularzy (`pola.json`)

Jeden plik opisuje każde pole, które zbieramy od uczestników. Z niego powstają formularze panelu,
walidacja (ta sama w przeglądarce i w Apps Script), kolumny Arkusza i eksporty. Dzięki temu pole
dodaje się lub zmienia w jednym miejscu, a nie w czterech.

Kontrakt API panelu (akcje, kody błędów, kształt odpowiedzi) jest w `api.md` – kopia
`makiety/kontrakt-api-etap-2.md` – i w `kontrakt-api-v3.md` (zmiany wersji 3: nowe pola rejestracji,
abstrakt jako PDF, eksport `build`). Zmiany tylko po uzgodnieniu, propozycje w raportach etapów.

**Wersja 3** (frontend v4): grupa `uczestnik` według kontraktu v3 pkt 1 (bez zgód, regulaminu,
oświadczeń, „kto płaci” i dodatków; faktura to `tak-nie` z polami nabywcy; daty pobytu; wymogi
żywieniowe; `jezyk`), bez grup `faktura` i `dodatki`, bez LaTeX-a (abstrakt to PDF – limity w `abstrakt`).

## Format

```json
{
  "wersja": 3,
  "abstrakt": { "typ": "application/pdf", "maksBajtow": 2097152, "strony": 1 },
  "formularze": {
    "<id formularza>": {
      "etykieta": "Nazwa formularza",
      "arkusz": "Nazwa karty w Arkuszu Google",
      "pola": [ { ...pole... } ]
    }
  }
}
```

Pola jednego pola:

| Klucz | Znaczenie |
|---|---|
| `id` | Stały identyfikator (małe litery, bez polskich znaków). Nie zmieniamy go po starcie rejestracji, bo wiąże dane w Arkuszu. |
| `etykieta` | Napis przy polu w formularzu. |
| `typ` | `tekst`, `tekst-dlugi`, `email`, `wybor` (jedna z `opcje`), `wybor-wiele`, `zgoda` (musi być zaznaczona, jeśli wymagana), `tak-nie`, `liczba`, `data`, `nip`, `msc` (kody MSC 2020, co najmniej jeden pełny), `msc-dzial` (dwie cyfry), `osoby` (lista osób z kolejnością), `sesja` (identyfikator z `sesje_lista`). Typ `latex` usunięty w wersji 3 (abstrakt to PDF). |
| `opcje` | Dla `wybor` i `wybor-wiele`: `[{wartosc, etykieta}]`. |
| `warunek` | Pole widoczne i sprawdzane tylko, gdy inne pole spełnia warunek: `{pole, rowne}`, `{pole, jedenZ: [...]}` albo `{pole, niepuste: true}` (np. dane do faktury). |
| `edytuje` | Kto zmienia wartość: `uczestnik` (domyślnie), `komitet` (w panelu tylko do odczytu, np. e-mail konta) albo `wszyscy`. |
| `min`, `maks` | Dla `osoby`: liczba osób; dla `liczba`: zakres. |
| `kolejnosc`, `zEmailem` | Dla `osoby`: przyciski „Wyżej / Niżej” i pole e-mail przy każdej osobie (np. organizatorzy sesji). |
| `autouzupelnianie` | Wartość atrybutu `autocomplete` w formularzu. |
| `ukryte` | Pole ustawia strona, a nie uczestnik (np. `jezyk` – wersja językowa formularza); bez kontrolki. |
| `wymagane` | Czy pole musi być wypełnione. |
| `maksDlugosc` | Limit znaków, sprawdzany w przeglądarce i w Apps Script. |
| `podpowiedz` | Opcjonalny tekst pomocniczy pod polem. |
| `kolumna` | Nagłówek kolumny w Arkuszu. |
| `publiczne` | Czy wartość może trafić na stronę publiczną (np. lista uczestników, i to tylko za zgodą). |
| `eksporty` | Do których eksportów komitetu trafia pole. |

## Co z niego powstanie

1. **Formularze** (`Web-Core`, Astro): `src/widoki/rejestracja/Pole.astro` bierze z `pola.json`
   wymagalność, limit znaków i `autocomplete`; układ i napisy (PL/EN) są w widokach i w `src/i18n`.
   Frontend v4 to na razie sam interfejs – nic nie jest wysyłane.
2. **Walidacja**: te same reguły dwa razy – `src/lib/walidacja.ts` w przeglądarce (dla wygody)
   i `Walidacja.js` w Apps Script (wiążąca). Komunikaty błędów są te same.
3. **Kolumny Arkusza**: Apps Script tworzy lub sprawdza nagłówki karty `arkusz` według `kolumna`.
   Kolejność kolumn = kolejność pól. Nowe pole dopisujemy na końcu, żeby nie przesuwać danych.
4. **Eksporty**: każdy eksport (np. lista uczestników, identyfikatory, faktury) bierze tylko pola,
   które go wymieniają w `eksporty`. Na stronę publiczną trafiają wyłącznie pola z `publiczne: true`.

## Zasady

- Zbieramy minimum (zob. koncepcja, „Dane, pola formularzy i RODO”). Nowe pole wymaga uzasadnienia celu.
- Bez danych szczególnych kategorii i bez PESEL, telefonu, adresu domowego. Wyjątek z kontraktu v3:
  `wymogi_zywieniowe` (pole nieobowiązkowe, tylko do organizacji Forum, kasowane po Forum – pkt 6).
- W tym pliku są tylko definicje pól, nigdy dane uczestników ani przykładowe wartości.
- Po zmianie tutaj podnieś `wersja`, gdy zmienia się znaczenie danych, i uruchom w `Web-Backend`:
  `npm run sync-pola -- --galaz <gałąź>`, potem wypchnij backend (zob. jego README). Panel wysyła
  `wersja` z każdym żądaniem; backend z inną wersją odpowiada `stara_wersja` („odśwież stronę”).

# Schemat migawki „Publikacja” (`publikacja.schema.json`)

Kształt programu, którego używa strona: jedna migawka JSON z programem, salami, sesjami,
wydarzeniami i publiczną listą uczestników (tylko osoby ze zgodą). Na razie strona generuje ją
z danych testowych przy każdym buildzie.

Etap 2: backend oddaje program w akcji `build` (z `BUILD_SECRET`) w innym kształcie – wiersze zakładki
Publikacja. `scripts/pobierz-dane.mjs` zapisuje je do `dane/build/publikacja.json` (poza gitem), ale
strona czyta stamtąd tylko listę uczestników i terminy; ujednolicenie kształtu programu to propozycja
zmiany kontraktu z raportu etapu 2.

- Źródło prawdy: `src/data/publikacja.ts` (zod). Plik `publikacja.schema.json` jest z niego
  generowany (`npm run dane-testowe`) i służy backendowi do sprawdzania wyniku. Nie edytujemy go ręcznie.
- Zod sprawdza też spójność: unikalne identyfikatory, istniejące sale i sesje, dzień z dni Forum,
  koniec po początku, dokładnie jedna osoba prezentująca. Tych reguł JSON Schema nie wyraża.
- Daty `RRRR-MM-DD` i godziny `GG:MM` są w czasie lokalnym Forum (`Europe/Warsaw`).
