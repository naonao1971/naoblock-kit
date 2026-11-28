// 新しい版のお知らせと「更新する」ボタン（0.2.0〜）
// 本番のファイルはスマホに数時間取っておかれる（Cloudflare max-age=14400）ので、マージ直後は古い部品が残ることがある。
// - 開いたときに版のファイル（例：src/version.js）だけをサーバーに聞き、新しい版があれば欄を出す
// - ページ（<html data-version>）と部品の版が食い違っているときも出す（古いファイルが混ざっている）
// - 「更新する」は、このページで読み込んだ同じサイトの js・css・json・html を cache: 'reload' で取り直してから再読み込み。
//   ふつうの再読み込みだと、スマホは取っておいた古い部品を使い続けることがあるため（iPhone・Android とも同じ作り）
// - 版を聞けない（オフライン）ときは何も出さない
// 見た目の CSS もここで差し込む（アプリに CSS を書かせない）
const CSS = `
.nk-update { display: flex; align-items: center; gap: 10px; box-sizing: border-box; width: 100%; max-width: 520px; margin: 0 auto 12px;
  padding: 10px 12px; border-radius: 12px; background: #fff8d6; border: 1px solid #e6c84a; color: #151515;
  font-size: 0.9rem; font-weight: 700; line-height: 1.5; text-align: left; }
.nk-update[hidden] { display: none; }
.nk-update-text { flex: 1; word-break: auto-phrase; }
.nk-update-btn { flex: none; min-height: 40px; padding: 0 14px; border: 0; border-radius: 10px; background: #da0534; color: #fff;
  font: inherit; font-weight: 900; cursor: pointer; }
.nk-update-btn:disabled { opacity: 0.7; cursor: default; }
`;

const TRIED_KEY = 'naoblock:update-tried'; // 「更新する」を押した先の版（押したのにまだ古いとき、案内を変える）
const SKIP = /\.(png|jpe?g|gif|webp|svg|mp4|webm|mp3|wav|woff2?)$/i; // 画像・動画・音・書体は取り直さない（数が多くて重い）

// 版のファイルの中身から番号を取り出す（export const VERSION = '88'; の形）。読めなければ null
export function parseVersion(text) {
  const m = String(text ?? '').match(/VERSION\s*=\s*['"](\d+)['"]/);
  return m ? m[1] : null;
}

// 出すかどうかを決める（画面を使わない決まりごと）
// current = 動いている部品の版、page = ページの版（<html data-version>）、latest = サーバーにある版（取れなければ null）
// 返り値：{ show, kind: 'newer' | 'mixed' | null, target }
export function updateState({ current, page, latest }) {
  const c = Number(current) || 0;
  const p = Number(page ?? current) || 0;
  const have = Math.max(c, p);
  if (latest != null && Number(latest) > have) return { show: true, kind: 'newer', target: String(latest) };
  if (c !== p) return { show: true, kind: 'mixed', target: String(have) };
  return { show: false, kind: null, target: null };
}

// 欄に出す文
export function updateText({ kind, target }, tried) {
  if (tried && tried === target) return `🆕 v${target} がまだ届いていません。少し時間をおいて、もう一度押してください`;
  return kind === 'newer' ? `🆕 新しい版（v${target}）があります` : '🆕 古いファイルが混ざっています';
}

// サーバーにある最新の版。取れなければ null（オフラインなど）
export async function latestVersion(versionUrl) {
  try {
    const u = new URL(versionUrl, location.href);
    u.searchParams.set('t', Date.now());
    const res = await fetch(u, { cache: 'no-store' });
    return res.ok ? parseVersion(await res.text()) : null;
  } catch {
    return null;
  }
}

// このページで読み込んだ同じサイトのファイル（ページ自身・js・css・json）＋ extra
function loadedUrls(extra = []) {
  const urls = new Set([location.href.split('#')[0]]);
  for (const e of performance.getEntriesByType('resource')) {
    try {
      const u = new URL(e.name);
      if (u.origin === location.origin && !SKIP.test(u.pathname)) urls.add(u.href);
    } catch { /* 読めない名前は飛ばす */ }
  }
  for (const p of extra) urls.add(new URL(p, location.href).href);
  return [...urls];
}

// 取り直してから再読み込み
export async function refreshAll({ target = '', extra = [] } = {}) {
  try { sessionStorage.setItem(TRIED_KEY, target); } catch { /* 覚えられなくても更新はする */ }
  await Promise.all(loadedUrls(extra).map((u) => fetch(u, { cache: 'reload' }).catch(() => {})));
  location.reload();
}

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  const st = document.createElement('style');
  st.dataset.naoblockKit = 'update';
  st.textContent = CSS;
  document.head.appendChild(st);
}

// お知らせ欄を作って mount の先頭に入れる。出す必要がなければ何もしない
// opts: { current（部品の版）, versionUrl（版のファイル）, mount（入れる先の要素）, page（省略時は <html data-version>）, extra（必ず取り直すファイル） }
// 返り値：出した欄の要素（出さなかったら null）
export async function showUpdateBar({ current, versionUrl, mount, page = document.documentElement.dataset.version, extra = [] }) {
  if (!mount) return null;
  const latest = await latestVersion(versionUrl);
  const state = updateState({ current, page, latest });
  if (!state.show) {
    try { sessionStorage.removeItem(TRIED_KEY); } catch { /* なにもしない */ }
    return null;
  }
  let tried = null;
  try { tried = sessionStorage.getItem(TRIED_KEY); } catch { /* なにもしない */ }
  ensureStyle();
  const bar = document.createElement('div');
  bar.className = 'nk-update';
  bar.setAttribute('role', 'status');
  const text = document.createElement('span');
  text.className = 'nk-update-text';
  text.textContent = updateText(state, tried);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'nk-update-btn';
  btn.textContent = '更新する';
  btn.onclick = () => {
    btn.disabled = true;
    btn.textContent = '更新中…';
    refreshAll({ target: state.target, extra: [versionUrl, ...extra] });
  };
  bar.append(text, btn);
  mount.prepend(bar);
  return bar;
}
