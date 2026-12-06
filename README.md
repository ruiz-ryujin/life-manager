# Michi 生活管理

今日のタスク・食事（kcal／たんぱく質）・体重・課題の締切・7点制の点数を1つにまとめた、スマホ中心の生活管理Webアプリ。

- 公開URL: https://ruiz-ryujin.github.io/life-manager/
- データはこの端末のブラウザ（localStorage）に保存。「記録」→「書き出す／読み込む」でJSONバックアップ。
- iPhone：Safariで開き「共有 → ホーム画面に追加」でアプリのように使える（オフラインでも表示）。

## 構成
| ファイル | 役割 |
|---|---|
| `index.html` | 画面の枠（`tools/build.py` がアイコンを埋め込んで生成） |
| `css/app.css` | デザイントークン → コンポーネント → 画面 |
| `js/core.js` | 曜日テンプレ・点数計算・ランク・締切・JSON入出力（DOMなしの純粋ロジック） |
| `js/views.js` | 画面の描画 |
| `js/app.js` | 保存/復元・画面遷移・操作・アニメーション |
| `js/art.js` | 自作SVG（キャラ「ミチ」・ランク章・ダイヤル・空状態の絵） |
| `sw.js` / `manifest.webmanifest` | PWA（オフライン表示・ホーム画面追加） |
| `DESIGN.md` | デザインプラン・判断記録 |

## 検証
```
node tests/core.test.mjs          # ロジック 26件
python3 -m http.server 8765 &     # ローカル配信
node tests/e2e.cjs                # 実ブラウザ 30件（tools/ で npm i が必要）
```
`?now=2026-12-07T19:00:00` を付けると日時を固定して確認できる。
