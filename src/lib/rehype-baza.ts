/**
 * Wtyczka rehype: linki z CMS pisane od korzenia strony („/program/edukacja/”) dostają prefiks
 * BASE (np. „/Web-Core/program/edukacja/”), żeby działały pod adresem projektu na GitHub Pages
 * i bez zmian po przejściu na własną domenę. Linki zewnętrzne, „//…” i kotwice zostają.
 */
interface Wezel {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: Wezel[];
}

export function rehypeBaza(baza: string) {
  const prefiks = baza.replace(/\/$/, '');
  const popraw = (w: Wezel) => {
    if (w.type === 'element' && w.tagName === 'a') {
      const href = w.properties?.href;
      if (typeof href === 'string' && href.startsWith('/') && !href.startsWith('//') && prefiks && !href.startsWith(`${prefiks}/`)) {
        w.properties!.href = prefiks + href;
      }
    }
    w.children?.forEach(popraw);
  };
  return () => (drzewo: Wezel) => {
    popraw(drzewo);
  };
}
