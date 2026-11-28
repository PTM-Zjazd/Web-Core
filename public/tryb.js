/*
 * Przed pierwszym malowaniem (bez mignięcia). Klasyczny skrypt z pliku, bez inline (pod CSP
 * script-src 'self').
 * - Tryb jasny/ciemny: domyślnie prefers-color-scheme; wybór z nagłówka zapisany w localStorage.
 *   ?tryb=dark|light ustawia tryb tylko dla tej strony (podgląd, testy).
 * - Konto: z tokenem `fmp-sesja` klasa „zalogowany” (menu: „Mój panel” zamiast „Zaloguj się”),
 *   z zapisanym następnym krokiem w `fmp-stan` także „z-krokiem” (strona główna). Treść wpisuje
 *   src/scripts/konto.ts; tu nic nie trafia do strony.
 */
(function () {
  var d = document.documentElement;
  d.classList.add('js');
  try {
    if (localStorage.getItem('fmp-sesja')) {
      d.classList.add('zalogowany');
      var s = JSON.parse(localStorage.getItem('fmp-stan') || 'null');
      if (s && s.nastepny_krok && typeof s.nastepny_krok.tekst === 'string') d.classList.add('z-krokiem');
    }
  } catch (e) {}
  var podglad = /[?&]tryb=(dark|light)(&|$)/.exec(location.search);
  if (podglad) {
    d.setAttribute('data-mode', podglad[1]);
    return;
  }
  try {
    var m = localStorage.getItem('fmp11-tryb');
    if (m === 'dark' || m === 'light') d.setAttribute('data-mode', m);
  } catch (e) {}
})();
