/// <reference types="vite/client" />

declare module 'virtual:seq-manifest' {
  import type { SeqEntry } from './engine/sequence-player';
  const manifest: Record<string, SeqEntry>;
  export default manifest;
}

declare module 'virtual:audio-manifest' {
  const files: Record<string, string>;
  export default files;
}

declare module 'virtual:real-assets' {
  const paths: string[];
  export default paths;
}
