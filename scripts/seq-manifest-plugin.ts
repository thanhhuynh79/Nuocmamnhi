import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import type { Plugin } from 'vite';

/**
 * Discovers footage sequences on disk so that adding footage is a file drop:
 *   public/assets/seq/<name>/<desktop|mobile>/frame_0001.webp …  (+ optional poster.webp)
 * Exposes them as `virtual:seq-manifest`. Folders starting with "_" (the generated demo) are
 * only included in dev or when NHI_DEMO=1, and are deleted from dist otherwise.
 */
const VIRTUAL = 'virtual:seq-manifest';
const RESOLVED = '\0' + VIRTUAL;
const AUDIO = 'virtual:audio-manifest';
const AUDIO_RESOLVED = '\0' + AUDIO;
const REAL = 'virtual:real-assets';
const REAL_RESOLVED = '\0' + REAL;
const FRAME = /^frame_(\d{4})\.(webp|jpg|jpeg|avif|png)$/;

export function seqManifest(): Plugin {
  let root = '';
  let includeDemo = false;
  let outDir = 'dist';
  const seqDir = () => path.join(root, 'public/assets/seq');

  async function scan() {
    const out: Record<string, Record<string, unknown>> = {};
    if (!fs.existsSync(seqDir())) return out;
    for (const name of fs.readdirSync(seqDir())) {
      if (name.startsWith('_') && !includeDemo) continue;
      const dir = path.join(seqDir(), name);
      if (!fs.statSync(dir).isDirectory()) continue;
      for (const variant of ['desktop', 'mobile']) {
        const vdir = path.join(dir, variant);
        if (!fs.existsSync(vdir)) continue;
        const frames = fs.readdirSync(vdir).filter((f) => FRAME.test(f)).sort();
        if (!frames.length) continue;
        const ext = FRAME.exec(frames[0])![2];
        const meta = await sharp(path.join(vdir, frames[0])).metadata();
        const poster = fs.readdirSync(vdir).find((f) => /^poster\.(webp|jpg|jpeg|avif|png)$/.test(f));
        (out[name] ??= {})[variant] = {
          base: `/assets/seq/${name}/${variant}/`,
          count: frames.length,
          ext,
          width: meta.width,
          height: meta.height,
          ...(poster ? { poster: `/assets/seq/${name}/${variant}/${poster}` } : {}),
        };
      }
    }
    return out;
  }

  return {
    name: 'nhi-seq-manifest',
    configResolved(c) {
      root = c.root;
      outDir = path.resolve(c.root, c.build.outDir);
      includeDemo = c.command === 'serve' || process.env.NHI_DEMO === '1';
    },
    resolveId(id) {
      if (id === VIRTUAL) return RESOLVED;
      if (id === AUDIO) return AUDIO_RESOLVED;
      if (id === REAL) return REAL_RESOLVED;
      return undefined;
    },
    async load(id) {
      if (id === REAL_RESOLVED) {
        // Image slots that hold a real file (not a generated placeholder, checked by hash).
        const pub = path.join(root, 'public');
        const regPath = path.join(pub, 'assets/placeholders.json');
        const reg: Record<string, string> = fs.existsSync(regPath) ? JSON.parse(fs.readFileSync(regPath, 'utf8')) : {};
        const real: string[] = [];
        for (const dir of ['assets/products', 'assets/photos/cuabe']) {
          const abs = path.join(pub, dir);
          if (!fs.existsSync(abs)) continue;
          for (const f of fs.readdirSync(abs)) {
            const rel = `${dir}/${f}`;
            const hash = crypto.createHash('sha1').update(fs.readFileSync(path.join(abs, f))).digest('hex');
            if (reg[rel] !== hash) real.push(`/${rel}`);
          }
        }
        return `export default ${JSON.stringify(real)};`;
      }
      if (id === AUDIO_RESOLVED) {
        // public/assets/audio/<cue>.(mp3|m4a|ogg|webm) → { cue: url }
        const dir = path.join(root, 'public/assets/audio');
        const files: Record<string, string> = {};
        if (fs.existsSync(dir)) {
          for (const f of fs.readdirSync(dir)) {
            const m = /^([\w-]+)\.(mp3|m4a|aac|ogg|webm)$/.exec(f);
            if (m) files[m[1]] = `/assets/audio/${f}`;
          }
        }
        return `export default ${JSON.stringify(files)};`;
      }
      if (id !== RESOLVED) return;
      return `export default ${JSON.stringify(await scan())};`;
    },
    configureServer(server) {
      server.watcher.add(seqDir());
      const reload = (f: string) => {
        if (!f.includes(`${path.sep}seq${path.sep}`)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', reload);
      server.watcher.on('unlink', reload);
    },
    closeBundle() {
      if (includeDemo) return;
      const seqOut = path.join(outDir, 'assets/seq');
      if (!fs.existsSync(seqOut)) return;
      for (const name of fs.readdirSync(seqOut)) {
        if (name.startsWith('_')) fs.rmSync(path.join(seqOut, name), { recursive: true, force: true });
      }
    },
  };
}
