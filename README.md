# naoblock-kit

ナノブロック組立図アプリ（[2D](https://builder.naoblock.jp) ・ [3D](https://builder-3d.naoblock.jp)）の共通部品です。
2D・3D で同じ演出やルールを 2 回書かないように、ここ 1 か所にまとめています。ビルドは不要です（素の ES Modules）。

| 部品 | 内容 |
|---|---|
| `sound` | 効果音（Web Audio、音声ファイルなし）とミュートの保存。2D の音（`click` `nope` `stepDone` `complete`）、3D の音（`place(n)` `miss` `layerDone` `clear`）、共通の `combo(n)` `heart()` |
| 演出 | `confetti(x, y, 枚数, 勢い)` 紙吹雪、`showCombo(el, n)`「◯コンボ！」、`popText(el, 文字)`、`flyHeart(盤面, onCatch)` 飛んでくる ♥ |
| ♥ | `createHeartBonus({ total, area, placed, onCatch })` 前半・後半に 1 回ずつ ♥ を飛ばす。`catchHeart(のこり, 最大)` 取ったときの結果、`heartsText` |
| PDF | `buildPdf(pages)` JPEG を 1 ページ 1 枚の A4 PDF に（外部ライブラリなし）、`dataUrlBytes` |
| 新しい版のお知らせ | `showUpdateBar({ current, versionUrl, mount })` 新しい版があれば「🆕 新しい版があります［更新する］」を `mount` の先頭に出す。押すと js・css・json を取り直して再読み込み。版のファイルは `export const VERSION = '88';` の形、ページの版は `<html data-version="88">`。オフラインでは出さない |

## 使い方

```js
import { sound, showCombo, createHeartBonus, catchHeart } from 'https://cdn.jsdelivr.net/gh/naonao1971/naoblock-kit@0.2.0/kit.js';

let lives = 3, bonus = 0;
const hearts = createHeartBonus({
  total: 120,                       // 全体のブロック数
  area: document.querySelector('#board'),
  onCatch() {
    const r = catchHeart(lives, 3);
    lives = r.lives; bonus += r.bonus;
    toast(r.text);
  },
});

// はめるたびに
combo++;
sound.place(combo);
showCombo(comboEl, combo);
hearts.check(placedCount);
// 完成・ゲームオーバー・やり直しのとき
hearts.stop();
```

### 新しい版のお知らせ

```js
import { showUpdateBar } from 'https://cdn.jsdelivr.net/gh/naonao1971/naoblock-kit@0.2.0/kit.js';
import { VERSION } from './version.js';

// 最初の画面の先頭に出す（出す必要がなければ何もしない）
showUpdateBar({ current: VERSION, versionUrl: 'src/version.js', mount: document.querySelector('#view-start') });
```

## きまり：LINE友だち限定のログアウト（4つ共通）

LINE友だち限定の中身を出すアプリは、ログアウトの形を次のとおりそろえます（2026-12-16 なおなお「LINE限定からのログアウトのUIは各機能なるべく合わせてもらいたい」。naoblock-builder Issue #112）。

| | きまり |
|---|---|
| 置き場所 | 限定の中身の**いちばん上**（緑のボタンのすぐ下）に1行。中身が長くても、スクロールせずに見つかるように |
| 文言 | 「LINE でログイン中です。ログアウト」。押せるのは「ログアウト」だけ（下線つきの文字リンクの見た目。緑のボタンにはしない） |
| 押したら | 確認なしでログアウトし、その画面の**ログイン前**の表示（「LINE でログインして開く」）に戻す。「友だちと確かめられた」覚え書き（localStorage など）があれば一緒に消す |

当てはまるアプリ：2D組立図（naoblock-builder B17）・3D組立図（naoblock-builder-3d B10）・LINE先行の入口（naoblock B34）・投稿サイト（naoblock-post B10）。
部品はアプリごとにちがうので kit には入れず、形だけここで決めます。新しく LINE友だち限定を作るときも、この形にします。

## 版の上げ方

1. `kit.js` の `KIT_VERSION` と `CHANGELOG.md` をそろえる
2. `node --test test/*.test.mjs` が通ること
3. main にマージしてから、同じ番号のタグを打つ（`git tag 0.1.1 && git push --tags`）
4. 2D・3D の読み込み先の番号を上げる PR を出す

タグを付け直すと jsDelivr に古いものが残るので、出した番号は使い回さず、直すときは次の番号にします。

## スキル（作品や遊びを足す手順）

`.claude/skills/naoblock/` に、Claude Code 用のスキルがあります。「2D にこの絵を足して」「このキャラを 3D にして」「2D・3D の両方に◯◯を足して」で使います。

- `SKILL.md`：どの道で進めるかの振り分けと、どの道でも守ること
- `references/add-2d.md`：2D に絵を足す
- `references/add-3d.md`：3D に作品を足す（宙づりチェック必須）
- `references/kit-change.md`：2D・3D 共通の演出やルールを kit で直して配る

いまは作者の手元（`~/dev` の下の道具）を前提にしています。
