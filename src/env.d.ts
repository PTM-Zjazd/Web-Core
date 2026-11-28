/** Zmienne środowiskowe builda (zob. src/config.ts). Obie publiczne – to nie są sekrety. */
interface ImportMetaEnv {
  readonly PUBLIC_API_TRYB?: string;
  readonly PUBLIC_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
