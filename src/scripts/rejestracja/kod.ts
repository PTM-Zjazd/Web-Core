/**
 * „Kod z e-maila” (src/widoki/rejestracja/Kod.astro) – sam interfejs: adres z formularza w zdaniu,
 * kod 6 cyfr → panel z komunikatem „Rejestracja zakończona” (szkic formularza znika),
 * „Wyślij ponownie” po 60 s odliczania (bez wysyłki).
 */
import { czytajPodglad, kodPoprawny, przejdz, usunSzkic, zapiszPodglad } from './wspolne';

const ODLICZANIE_S = 60;
const form = document.querySelector<HTMLFormElement>('[data-kod-rejestracji]');
const lead = document.querySelector<HTMLElement>('[data-kod-lead]');
const za = document.querySelector<HTMLElement>('[data-ponownie-za]');
const ponownie = document.querySelector<HTMLButtonElement>('[data-ponownie]');
const status = document.querySelector<HTMLElement>('[data-ponownie-status]');

const { email } = czytajPodglad();
if (lead && email && lead.dataset.wzor) {
  const [przed = '', po = ''] = lead.dataset.wzor.split('{email}');
  const b = document.createElement('b');
  b.textContent = email;
  lead.replaceChildren(przed, b, po);
}

function odliczaj(): void {
  if (!za || !ponownie) return;
  let zostalo = ODLICZANIE_S;
  const pokaz = () => {
    const m = Math.floor(zostalo / 60);
    const s = String(zostalo % 60).padStart(2, '0');
    za.textContent = (za.dataset.wzor ?? '').replace('{czas}', `${m}:${s}`);
  };
  za.hidden = false;
  ponownie.hidden = true;
  pokaz();
  const zegar = window.setInterval(() => {
    zostalo -= 1;
    if (zostalo > 0) return pokaz();
    window.clearInterval(zegar);
    za.hidden = true;
    ponownie.hidden = false;
  }, 1000);
}

ponownie?.addEventListener('click', () => {
  if (status) status.textContent = status.dataset.tekst ?? '';
  odliczaj();
  // Przycisk znika na czas odliczania – fokus wraca do pola kodu.
  document.getElementById('rf-kod')?.focus();
});
odliczaj();

form?.addEventListener('submit', (z) => {
  z.preventDefault();
  const pole = form.querySelector<HTMLInputElement>('input[name="kod"]');
  const blad = form.querySelector<HTMLElement>('#rf-kod-blad');
  const ok = kodPoprawny(pole?.value ?? '');
  if (ok) pole?.removeAttribute('aria-invalid');
  else pole?.setAttribute('aria-invalid', 'true');
  if (blad) blad.textContent = ok ? '' : (form.dataset.format ?? '');
  if (!ok) {
    pole?.focus();
    return;
  }
  usunSzkic();
  zapiszPodglad({ nowe: true });
  przejdz(form.dataset.cel);
});
