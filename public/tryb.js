/*
 * Tryb jasny/ciemny przed pierwszym malowaniem (bez mignięcia). Klasyczny skrypt z pliku,
 * bez inline (pod CSP script-src 'self'). Domyślnie prefers-color-scheme; wybór z nagłówka
 * zapisany w localStorage. ?tryb=dark|light ustawia tryb tylko dla tej strony (podgląd, testy).
 */
(function () {
  var d = document.documentElement;
  d.classList.add('js');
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
