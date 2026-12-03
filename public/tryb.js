/*
 * Motyw przed pierwszym malowaniem (bez mignięcia). Klasyczny skrypt z pliku, bez inline
 * (pod CSP script-src 'self').
 *
 * Domyślnie jasny, bez względu na ustawienie systemu: <html data-motyw="jasny"> w Baza.astro
 * (także bez JavaScriptu). Wybór z paska zapisuje src/scripts/naglowek.ts w localStorage (klucz
 * fmp11-motyw: „ciemny” albo „jasny”), a tu wraca jako <html data-motyw="…">. ?motyw=ciemny|jasny ustawia motyw tylko dla tej strony
 * (podgląd, zrzuty ekranu, testy).
 */
(function () {
  var d = document.documentElement;
  d.classList.add('js');
  var podglad = /[?&]motyw=(ciemny|jasny)(&|$)/.exec(location.search);
  if (podglad) {
    d.setAttribute('data-motyw', podglad[1]);
    return;
  }
  try {
    var m = localStorage.getItem('fmp11-motyw');
    if (m === 'ciemny' || m === 'jasny') d.setAttribute('data-motyw', m);
  } catch (e) {}
})();
