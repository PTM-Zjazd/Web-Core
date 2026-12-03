/**
 * Mapa nieba na okładce telefonu (układ do 699 px) obracana na płótnie (<canvas>).
 *
 * Dlaczego płótno (grudzień 2026): żywe SVG z mix-blend-mode i maską CSS Firefox na telefonie przerysowywał
 * w każdej klatce ruchu okładki i okładka rwała (Chrome składa to na karcie graficznej i nie rwie). Gotowy
 * obraz (niebo-telefon.svg) ma zanik w dół wbudowany, więc nie może się obracać – zanik obracałby się razem
 * z tarczą; żywe SVG z samą maską (bez mieszania) przy szybkim obrocie nadal rwało. Tu skrypt sam składa
 * klatkę: tarcza i obwód (stoją), obrócony rysunek, obiekty działów w obróconych miejscach, ale poziomo
 * (jak .kontra), na końcu zanik (destination-in). Dla przeglądarki to zwykły obraz bez maski i bez mieszania.
 *
 * Od dotknięcia okładki do końca jazdy (html.okl-ruch) płótno stoi – nic się nie rysuje, okładka
 * przesuwa gotowy obraz; po puszczeniu obrót rusza łagodnie (ROZPED). Też stoi, gdy okładki nie widać
 * (bez-okladki, poza ekranem), w ukrytej karcie i w układzie komputera (tam obraca się żywa mapa, CSS).
 * Do czasu wczytania źródła (niebo-plotno.svg) widać gotowy obraz – ten sam rysunek w tym samym kącie.
 * prefers-reduced-motion: bez płótna, zostaje gotowy obraz.
 */
import { BASE } from '../config';

interface Dane {
  wys: number;
  komorka: number;
  wRzedzie: number;
  kat: number;
  obiekty: [number, number][];
}

/** Promień obwodu tarczy w układzie mapy – najszybciej przesuwające się miejsca. */
const R_OBWODU = 304;
/** Największy krok obrotu między klatkami na obwodzie (px ekranu) – poniżej nie widać skoków. */
const KROK_PX = 0.35;
/** Po puszczeniu (i po wczytaniu) obrót rusza łagodnie: pełne tempo po tylu ms. */
const ROZPED = 900;

/** Pełny obrót – jak żywa mapa na komputerze (glowna.css, .niebo). */
const OKRES = 480_000;

export function nieboNaPlotnie(fig: HTMLElement): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const telefon = matchMedia('(max-width: 699px)');
  if (telefon.matches) {
    uruchom(fig, telefon);
    return;
  }
  // strona otwarta w układzie komputera – płótno dopiero, gdy okno zwęzi się do układu telefonu
  telefon.addEventListener('change', function raz() {
    if (!telefon.matches) return;
    telefon.removeEventListener('change', raz);
    uruchom(fig, telefon);
  });
}

function uruchom(fig: HTMLElement, telefon: MediaQueryList): void {
  const okres = OKRES;
  const dane = JSON.parse(fig.dataset.nieboPlotno ?? 'null') as Dane | null;
  const plotno = document.createElement('canvas');
  const ctx = plotno.getContext('2d');
  const zrodlo = document.createElement('canvas');
  const zctx = zrodlo.getContext('2d');
  if (!dane || !ctx || !zctx) return;
  const { wys, komorka, wRzedzie, kat, obiekty } = dane;
  const html = document.documentElement;
  const obraz = new Image();
  plotno.className = 'okl__niebo-plotno';
  plotno.setAttribute('aria-hidden', 'true');

  let s = 0; // px urządzenia na jednostkę mapy
  let t = 0; // ms obrotu (bez przerw)
  let ostatni = 0;
  let wznowiono = 0;
  let petla = 0;
  let widoczna = true;
  let gotowe = false;
  let krok = 16; // ms między klatkami (rasteryzuj)

  /** Źródło w rozdzielczości ekranu; true, gdy płótno ma wymiary. */
  function rasteryzuj() {
    const szer = fig.getBoundingClientRect().width;
    if (!szer) return false;
    const noweS = (szer * devicePixelRatio) / 640;
    if (s && Math.abs(noweS - s) / s < 0.01) return true;
    s = noweS;
    zrodlo.width = Math.round(obraz.naturalWidth * s);
    zrodlo.height = Math.round(obraz.naturalHeight * s);
    zctx!.drawImage(obraz, 0, 0, zrodlo.width, zrodlo.height);
    plotno.width = Math.round(640 * s);
    plotno.height = Math.round(wys * s);
    const pxNaMs = ((2 * Math.PI * R_OBWODU * (szer / 640)) / okres) * devicePixelRatio;
    krok = Math.max(16, KROK_PX / pxNaMs);
    return true;
  }

  function rysuj() {
    const c = ctx!;
    const W = plotno.width;
    const H = plotno.height;
    const a = ((kat - (360 * t) / okres) * Math.PI) / 180;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const m = 640 * s;
    const k = komorka * s;
    c.globalCompositeOperation = 'source-over';
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, H);
    c.drawImage(zrodlo, 0, 0, W, H, 0, 0, W, H); // tarcza i obwód
    c.setTransform(cos, sin, -sin, cos, m / 2, m / 2);
    c.drawImage(zrodlo, 0, wys * s, m, m, -m / 2, -m / 2, m, m); // obrócony rysunek
    c.setTransform(1, 0, 0, 1, 0, 0);
    obiekty.forEach(([x, y], i) => {
      const px = 320 + (x - 320) * cos - (y - 320) * sin;
      const py = 320 + (x - 320) * sin + (y - 320) * cos;
      if (py - komorka / 2 > wys) return;
      const zx = (i % wRzedzie) * k;
      const zy = (wys + 640 + Math.floor(i / wRzedzie) * komorka) * s;
      c.drawImage(zrodlo, zx, zy, k, k, (px - komorka / 2) * s, (py - komorka / 2) * s, k, k);
    });
    // zanik w dół jak dawna maska: pełny do 16 % wysokości tarczy, przezroczysty od 30 %
    const g = c.createLinearGradient(0, 0.16 * m, 0, 0.3 * m);
    g.addColorStop(0, '#000');
    g.addColorStop(1, 'rgb(0 0 0 / 0)');
    c.globalCompositeOperation = 'destination-in';
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';
  }

  const czynne = () =>
    gotowe &&
    widoczna &&
    telefon.matches &&
    !document.hidden &&
    !html.classList.contains('okl-ruch') &&
    !html.classList.contains('bez-okladki');

  function klatka(teraz: number) {
    petla = 0;
    if (!czynne()) return;
    if (!wznowiono) wznowiono = teraz;
    if (!ostatni || teraz - ostatni >= krok) {
      const p = Math.min(1, (teraz - wznowiono) / ROZPED);
      if (ostatni) t += Math.min(teraz - ostatni, 250) * p * p * (3 - 2 * p);
      ostatni = teraz;
      rysuj();
    }
    petla = requestAnimationFrame(klatka);
  }

  /** Pętla chodzi tylko wtedy, gdy płótno jest czynne; po przerwie obrót rusza z tego samego kąta. */
  function sprawdz() {
    if (czynne()) {
      if (!petla) {
        ostatni = 0;
        wznowiono = 0;
        petla = requestAnimationFrame(klatka);
      }
    } else if (petla) {
      cancelAnimationFrame(petla);
      petla = 0;
    }
  }

  obraz.src = `${BASE}/niebo-plotno.svg`;
  obraz
    .decode()
    .then(() => {
      if (!rasteryzuj()) return;
      rysuj();
      fig.querySelector('picture')?.after(plotno);
      fig.classList.add('na-plotnie');
      gotowe = true;
      new MutationObserver(sprawdz).observe(html, { attributes: true, attributeFilter: ['class'] });
      document.addEventListener('visibilitychange', sprawdz);
      new IntersectionObserver((w) => {
        widoczna = w.some((e) => e.isIntersecting);
        sprawdz();
      }).observe(fig);
      const nowyRozmiar = () => {
        if (telefon.matches && rasteryzuj()) rysuj();
        sprawdz();
      };
      window.addEventListener('resize', nowyRozmiar);
      telefon.addEventListener('change', nowyRozmiar);
      sprawdz();
    })
    .catch(() => {
      // bez płótna zostaje gotowy obraz
    });
}
