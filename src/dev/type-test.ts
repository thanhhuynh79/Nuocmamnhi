// Dev-only check page for M0 acceptance. Not part of the production build.
import '../styles/fonts.css';
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/chapters.css';
import { applyTo } from '../engine/i18n';

applyTo(document);

const months = Array.from({ length: 11 }, (_, i) => String(i + 1).padStart(2, '0'));
document.querySelector('.tt__months')!.innerHTML = months.map((m) => `<span class="digits">${[...m].map((d) => `<span>${d}</span>`).join('')}</span>`).join(' ');
document.querySelector('.tt__months-text')!.textContent = months.join(' ');

const css = getComputedStyle(document.documentElement);
const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ink = css.getPropertyValue('--ink').trim();
const list = document.querySelector('.tt__swatches')!;
for (const name of ['--ink', '--amber', '--amber-glow', '--salt', '--kraft', '--rust']) {
  const hex = css.getPropertyValue(name).trim();
  const [a, b] = [lum(hex), lum(ink)].sort((x, y) => y - x);
  const ratio = ((a + 0.05) / (b + 0.05)).toFixed(2);
  const li = document.createElement('li');
  li.innerHTML = `<span style="background:${hex}"></span><code>${name} ${hex}</code><code>${ratio}:1 ${Number(ratio) >= 4.5 ? 'AA' : Number(ratio) >= 3 ? 'AA large' : 'decorative only'}</code>`;
  list.append(li);
}

const cols = document.querySelector('.tt__cols')!;
cols.classList.add('grid');
for (let i = 0; i < 12; i++) cols.append(document.createElement('span'));

void document.fonts.ready.then(() => {
  const loaded = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight} ${f.style}`);
  document.querySelector('.tt__fonts')!.textContent = [...new Set(loaded)].join('\n');
});

const style = document.createElement('style');
style.textContent = `
.tt__main{row-gap:3rem;padding-block:3rem}.tt__main>*{grid-column:1/-1;display:grid;gap:.75rem}
.tt__swatches{display:grid;gap:.5rem}.tt__swatches li{display:flex;gap:1rem;align-items:center;font-size:.85rem}
.tt__swatches span{width:48px;height:32px;border:1px solid var(--line)}
.tt__cols{padding:0!important;height:48px}.tt__cols span{background:rgba(200,121,28,.25)}
.tt__cols span:nth-child(n+5){display:none}@media(min-width:900px){.tt__cols span:nth-child(n+5){display:block}}
pre{font-size:.8rem;color:var(--salt-dim)}`;
document.head.append(style);
