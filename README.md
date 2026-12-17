# 21・ラウンジ・クラッシュ

レトロフューチャーな会員制カジノラウンジを 3D で歩き回り、ディーラー「ノア」と 21 で勝負する
探索 × カードバトルゲーム。Web とスマホ（Android APK）向け。

## ダウンロード（Android）

[21LoungeCrash-1.0.0.apk](https://raw.githubusercontent.com/yukiaisu1025/21-Lounge-Crash.app/apk/21LoungeCrash-1.0.0.apk)
（`apk` ブランチに置いています。インストール時は「この提供元のアプリを許可」をオンにしてください）

## 遊び方

1. **探索** — ラウンジを歩いて、ノアの癖やイカサマ対策の手がかり、隠しチップ、トリックカードを集める。
2. **ドリーム宣言** — 賭けるチップと「目標連勝数」を宣言する。目標が高いほど倍率が上がる。
3. **21 バトル** — 21 に近い方が勝ち、22 以上はバスト。宣言した連勝を達成すればドリーム、1 敗でもすればクラッシュ。

| 操作 | PC | スマホ |
| --- | --- | --- |
| 移動 | WASD / 矢印キー（Shift で走る） | 画面左下をドラッグ |
| 視点 | マウスでドラッグ | 画面右側をドラッグ |
| 調べる | E / Space / クリック | 「調べる」ボタン / タップ |
| ヒット / スタンド | H / S | ボタン |
| 手帳 | N / Tab | 「手帳」ボタン |

セーブはブラウザ（端末）内に自動で保存されます。

## 開発

依存ライブラリなしの ES モジュール構成です（three.js は `vendor/` に同梱）。

```bash
npm install
npm run serve        # http://localhost:8080 で確認
npm run build:web    # www/ に配布用ファイルを作成
npm run sync         # www/ を作り、Android プロジェクトへ反映（Node 24 以上）
npm run apk          # デバッグ版 APK を作成（Android SDK が必要）
```

APK は `android/app/build/outputs/apk/debug/app-debug.apk` にできます。

- `js/data.js` — 倍率表、トリックカード、エリア、手がかりなどのデータ
- `js/battle.js` — ベットとカードバトル
- `js/noa.js` — ディーラー・ノアの設定、台詞、立ち絵
- `js/areas.js` / `js/story.js` — 4 つのエリアと、各ギミック・謎解き
- `js/world.js` — 3D 描画と移動操作
- `js/audio.js` — 連勝数でテンポと緊張感が変わる BGM と効果音（すべてプログラムで生成）
- `js/cursor.js` — 紫のカクテルグラスのマウスカーソル
