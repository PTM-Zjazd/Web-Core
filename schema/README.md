# Schemat pól formularzy (`pola.json`)

Jeden plik opisuje każde pole, które zbieramy od uczestników. Z niego powstają formularze panelu,
walidacja (ta sama w przeglądarce i w Apps Script), kolumny Arkusza i eksporty. Dzięki temu pole
dodaje się lub zmienia w jednym miejscu, a nie w czterech.

Kontrakt API panelu (akcje, kody błędów, kształt odpowiedzi) jest w `api.md` – kopia
`makiety/kontrakt-api-etap-2.md`; zmiany tylko po uzgodnieniu, propozycje w raportach etapów.

## Format

```json
{
  "wersja": 2,
  "latex": { ... dozwolone komendy LaTeX-a ... },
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
| `typ` | `tekst`, `tekst-dlugi`, `email`, `wybor` (jedna z `opcje`), `wybor-wiele`, `zgoda` (musi być zaznaczona, jeśli wymagana), `tak-nie`, `liczba`, `data`, `nip`, `msc` (kody MSC 2020, co najmniej jeden pełny), `msc-dzial` (dwie cyfry), `latex` (abstrakt z wzorami), `osoby` (lista osób z kolejnością), `sesja` (identyfikator z `sesje_lista`). |
| `opcje` | Dla `wybor` i `wybor-wiele`: `[{wartosc, etykieta}]`. |
| `warunek` | Pole widoczne i sprawdzane tylko, gdy inne pole spełnia warunek: `{pole, rowne}`, `{pole, jedenZ: [...]}` albo `{pole, niepuste: true}` (np. dane do faktury). |
| `edytuje` | Kto zmienia wartość: `uczestnik` (domyślnie), `komitet` (w panelu tylko do odczytu, np. e-mail konta) albo `wszyscy`. |
| `min`, `maks` | Dla `osoby`: liczba osób; dla `liczba`: zakres. |
| `kolejnosc`, `zEmailem` | Dla `osoby`: przyciski „Wyżej / Niżej” i pole e-mail przy każdej osobie (np. organizatorzy sesji). |
| `autouzupelnianie` | Wartość atrybutu `autocomplete` w formularzu. |
| `wymagane` | Czy pole musi być wypełnione. |
| `maksDlugosc` | Limit znaków, sprawdzany w przeglądarce i w Apps Script. |
| `podpowiedz` | Opcjonalny tekst pomocniczy pod polem. |
| `kolumna` | Nagłówek kolumny w Arkuszu. |
| `publiczne` | Czy wartość może trafić na stronę publiczną (np. lista uczestników, i to tylko za zgodą). |
| `eksporty` | Do których eksportów komitetu trafia pole. |

## Co z niego powstanie

1. **Formularz w panelu** (`Web-Core`, Astro): `src/components/panel/Pole.astro` czyta `pola.json`
   przy budowie i rysuje pola w podanej kolejności, z etykietą, podpowiedzią, warunkami widoczności,
   licznikiem znaków i miejscem na błąd powiązanym z polem (`aria-describedby`).
2. **Walidacja**: te same reguły dwa razy – `src/lib/walidacja.ts` w przeglądarce (dla wygody)
   i `Walidacja.js` w Apps Script (wiążąca). Komunikaty błędów są te same.
3. **Kolumny Arkusza**: Apps Script tworzy lub sprawdza nagłówki karty `arkusz` według `kolumna`.
   Kolejność kolumn = kolejność pól. Nowe pole dopisujemy na końcu, żeby nie przesuwać danych.
4. **Eksporty**: każdy eksport (np. lista uczestników, identyfikatory, faktury) bierze tylko pola,
   które go wymieniają w `eksporty`. Na stronę publiczną trafiają wyłącznie pola z `publiczne: true`.

## Zasady

- Zbieramy minimum (zob. koncepcja, „Dane, pola formularzy i RODO”). Nowe pole wymaga uzasadnienia celu.
- Bez danych szczególnych kategorii (zdrowie, dieta religijna) i bez PESEL, telefonu, adresu domowego.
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
