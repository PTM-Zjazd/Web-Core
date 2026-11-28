# Schemat pól formularzy (`pola.json`)

Jeden plik opisuje każde pole, które zbieramy od uczestników. Z niego powstaną formularz, walidacja,
kolumny Arkusza i eksporty. Dzięki temu pole dodaje się lub zmienia w jednym miejscu, a nie w czterech.

Generatora jeszcze nie ma. Ten plik ustala format, a kolejne etapy będą z niego czytać.

## Format

```json
{
  "wersja": 1,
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
| `typ` | `tekst`, `email`, `wybor`, `zgoda`, `tekst-dlugi` (lista rozszerzalna). |
| `wymagane` | Czy pole musi być wypełnione. |
| `maksDlugosc` | Limit znaków, sprawdzany w przeglądarce i w Apps Script. |
| `podpowiedz` | Opcjonalny tekst pomocniczy pod polem. |
| `kolumna` | Nagłówek kolumny w Arkuszu. |
| `publiczne` | Czy wartość może trafić na stronę publiczną (np. lista uczestników, i to tylko za zgodą). |
| `eksporty` | Do których eksportów komitetu trafia pole. |

## Co z niego powstanie

1. **Formularz w panelu** (`Web-Core`, Astro): komponent czyta `pola.json` przy budowie i rysuje pola
   w podanej kolejności, z etykietą, podpowiedzią i atrybutami `required` i `maxlength`.
2. **Walidacja**: te same reguły dwa razy. W przeglądarce dla wygody, w Apps Script dla bezpieczeństwa,
   bo tylko walidacja na serwerze jest wiążąca.
3. **Kolumny Arkusza**: Apps Script tworzy lub sprawdza nagłówki karty `arkusz` według `kolumna`.
   Kolejność kolumn = kolejność pól. Nowe pole dopisujemy na końcu, żeby nie przesuwać danych.
4. **Eksporty**: każdy eksport (np. lista uczestników, identyfikatory, faktury) bierze tylko pola,
   które go wymieniają w `eksporty`. Na stronę publiczną trafiają wyłącznie pola z `publiczne: true`.

## Zasady

- Zbieramy minimum (zob. koncepcja, „Dane, pola formularzy i RODO”). Nowe pole wymaga uzasadnienia celu.
- Bez danych szczególnych kategorii (zdrowie, dieta religijna) i bez PESEL, telefonu, adresu domowego.
- W tym pliku są tylko definicje pól, nigdy dane uczestników ani przykładowe wartości.
- Po zmianie tutaj uruchom w `Web-Backend`: `npm run sync-pola` i wypchnij backend (zob. jego README).

# Schemat migawki „Publikacja” (`publikacja.schema.json`)

Kontrakt między backendem (Apps Script) a stroną: jedna migawka JSON z programem, salami,
sesjami, wydarzeniami i publiczną listą uczestników (tylko osoby ze zgodą). Strona pobiera ją przy
buildzie z `API_URL?akcja=publikacja`. Dopóki `API_URL` jest puste, strona generuje dane testowe
o tym samym kształcie.

- Źródło prawdy: `src/data/publikacja.ts` (zod). Plik `publikacja.schema.json` jest z niego
  generowany (`npm run dane-testowe`) i służy backendowi do sprawdzania wyniku. Nie edytujemy go ręcznie.
- Zod sprawdza też spójność: unikalne identyfikatory, istniejące sale i sesje, dzień z dni Forum,
  koniec po początku, dokładnie jedna osoba prezentująca. Tych reguł JSON Schema nie wyraża.
- Daty `RRRR-MM-DD` i godziny `GG:MM` są w czasie lokalnym Forum (`Europe/Warsaw`).
