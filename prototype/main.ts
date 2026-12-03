/**
 * نموذج نصي للاختبار مع لاعبين حقيقيين. بدون تصميم عن قصد:
 * السؤال الوحيد هنا هل القرارات ممتعة.
 */
import { PLAY } from '../src/data/balance';
import { TRAITS } from '../src/data/traits';
import { chief, kin, nm, type PlayState } from '../src/engine/dilemma';
import { choose, startPlay, summary } from '../src/engine/play';

const KEY = 'silala-proto-v1';
const app = document.getElementById('app')!;
let p: PlayState;
let seed: number;

function esc(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
}

function newGame(s?: number): void {
  seed = s ?? (Date.now() % 1e9);
  p = startPlay(seed);
  save();
  render();
}

function save(): void {
  try { localStorage.setItem(KEY, JSON.stringify({ seed, p })); } catch { /* وضع خاص */ }
}

function load(): boolean {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    seed = d.seed;
    p = d.p;
    return true;
  } catch { return false; }
}

function meter(label: string, v: number): string {
  const low = v <= 20 ? ' class="low"' : '';
  return `<div class="m"><span>${label}</span><meter min="0" max="100" low="21" optimum="80" value="${v}"></meter><b${low}>${v}</b></div>`;
}

function render(): void {
  const c = chief(p);
  const family = kin(p).sort((a, b) => b.age - a.age).map((x) => {
    const traits = x.traits.map((t) => TRAITS[t].label).join('، ') || '—';
    const warn = x.loyalty < 30 ? ' class="low"' : '';
    return `<li>${esc(nm(p, x))} · ${x.age} · ${esc(traits)} · الولاء <b${warn}>${x.loyalty}</b></li>`;
  }).join('');
  const log = p.log.slice(-8).reverse().map((e) => `<li><small>${e.year}</small> ${esc(e.text)}</li>`).join('');

  let main: string;
  if (p.over) {
    const text = `${p.over.won ? 'فزت' : 'خسرت'} — ${p.over.reason}\n${summary(p)}\nالبذرة: ${seed}`;
    main = `
      <section class="card over">
        <h2>${p.over.won ? 'انتصار' : 'النهاية'}</h2>
        <p>${esc(p.over.reason)}</p>
        <p>${esc(summary(p))}</p>
        <button id="copy">انسخ النتيجة وأرسلها</button>
        <textarea id="result" hidden readonly rows="4">${esc(text)}</textarea>
        <button id="again" class="sec">العب من جديد</button>
      </section>`;
    setTimeout(() => {
      document.getElementById('copy')!.onclick = () => {
        const btn = document.getElementById('copy') as HTMLButtonElement;
        const fallback = () => {
          // النسخ ممنوع في بعض المتصفحات: نعرض النص لينسخه اللاعب بيده
          const t = document.getElementById('result') as HTMLTextAreaElement;
          t.hidden = false;
          t.select();
          btn.textContent = 'انسخ النص من المربع';
        };
        try {
          navigator.clipboard.writeText(text).then(() => { btn.textContent = 'تم النسخ'; }, fallback);
        } catch { fallback(); }
      };
      document.getElementById('again')!.onclick = () => newGame();
    });
  } else {
    const card = p.card!;
    main = `
      ${p.lastOutcome ? `<p class="outcome">${esc(p.lastOutcome)}</p>` : ''}
      <section class="card">
        <p class="q">${esc(card.text)}</p>
        ${card.choices.map((ch, i) => `<button data-i="${i}">${esc(ch)}</button>`).join('')}
      </section>`;
  }

  app.innerHTML = `
    <header>
      <div><b>${esc(nm(p, c))}</b> — ${c.age} سنة</div>
      <div>السنة ${p.world.year} من ${PLAY.WIN_YEARS} · الدور ${p.turn}</div>
      ${meter('الهيبة', p.haiba)}
      ${meter('الرزق', p.rizq)}
    </header>
    ${main}
    <details><summary>العائلة (${kin(p).length})</summary><ul>${family}</ul></details>
    <details open><summary>ما صار مؤخراً</summary><ul>${log}</ul></details>
    <footer><button id="reset" class="link">لعبة جديدة</button></footer>`;

  app.querySelectorAll<HTMLButtonElement>('button[data-i]').forEach((b) => {
    b.onclick = () => { choose(p, Number(b.dataset.i)); save(); render(); window.scrollTo(0, 0); };
  });
  // ضغطتين بدل confirm (ممنوع داخل الإطار)
  const reset = document.getElementById('reset') as HTMLButtonElement;
  reset.onclick = () => {
    if (reset.dataset.armed) newGame();
    else { reset.dataset.armed = '1'; reset.textContent = 'متأكد؟ اضغط مرة ثانية'; }
  };
}

const urlSeed = Number(new URLSearchParams(location.search).get('seed'));
if (urlSeed) newGame(urlSeed);
else if (load()) render();
else newGame();
