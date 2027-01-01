# 自作広告配信システム（ad）

Web小説活動（制作者：匿名の作家さん / Anonymous Writer）における、複数のWebサイト（公式サイト『物語の帰り道』や便利ツール集『Anonymous Writer's Lab』など）で共通利用できる、サーバーサイド処理不要の軽量・自作広告配信システムです。

GitHub Pages（`https://aw-anonymous-writer.github.io/ad/`）上で静的ファイル（HTML / CSS / JavaScript / JSON）のみで動作します。

---

## 主な特徴

- **目録ファイル不要のシンプル管理**：全体の制御を行う `meta.json` と、連番フォルダ（`items/1/`, `items/2/` ...）だけで管理可能。
- **重み付きランダム抽選**：配信停止（`disabledIds`）や優先表示（`priorityIds`：出現確率3倍）をJSON編集だけで切り替え可能。同ページ内に複数枠がある場合は重複を抑制します。
- **CSS仮バナーへの自動フォールバック**：バナー画像が未用意・読み込み失敗時は、`info.json` のタイトルとキャッチコピーを使ったデザイン済み仮バナーを自動表示します。
- **設置側サイトへの影響ゼロ**：広告用CSSはスクリプトから自動注入され、`aw-ad-` プレフィックスで名前空間を保護。スマホ画面では横幅がはみ出さないよう自動縮小されます。
- **PRバッジ切り替え**：`meta.json` の設定ひとつで右上の「PR」ラベルの表示・非表示を一括制御できます。

---

## ディレクトリ構成

```text
ad/
├── README.md
├── ad-loader.js          # 広告抽選・描画スクリプト
├── meta.json             # 広告システム全体の制御メタ情報
└── items/                # 連番の広告フォルダ格納場所（1, 2, 3...）
    ├── 1/
    │   ├── info.json     # 飛び先URL・タイトル・キャッチコピー
    │   ├── 728x90.png    # PC横長バナー画像（任意）
    │   ├── 300x250.png   # 汎用レクタングル画像（任意）
    │   └── 320x100.png   # スマホ横長バナー画像（任意）
    └── 2/
        ├── info.json
        └── ...
```

---

## 設定ファイルの仕様

### 1. `meta.json`（全体制御）

```json
{
  "totalCount": 2,
  "disabledIds": [],
  "priorityIds": [1],
  "showPrBadge": true
}
```

| キー | 型 | 説明 |
| :--- | :--- | :--- |
| `totalCount` | number | 現在登録されている広告の最大番号（例：`3` なら `1`〜`3` が抽選対象） |
| `disabledIds` | number[] | 表示を停止・除外する広告番号の配列（例：`[2]`） |
| `priorityIds` | number[] | 優先表示する広告番号の配列（出現確率を3倍に優遇） |
| `showPrBadge` | boolean | 広告枠の右上に「PR」バッジを表示するかどうか（`true` / `false`） |

### 2. `items/{番号}/info.json`（個別広告情報）

```json
{
  "url": "https://aw-anonymous-writer.github.io/index.html",
  "title": "物語の帰り道｜匿名の作家さん 公式サイト",
  "copy": "公開中のWeb小説一覧や最新話のお知らせ、創作の裏話をお届けしています。"
}
```

| キー | 型 | 説明 |
| :--- | :--- | :--- |
| `url` | string | クリック時の遷移先URL（`http:` / `https:` のみ許可・新規タブで開きます） |
| `title` | string | 作品タイトル（画像の `alt` 属性・仮バナーの見出しに使用） |
| `copy` | string | 短いキャッチコピー（仮バナーの説明文に使用） |

---

## 設置側サイトでの使い方

広告を表示したい場所に `<div class="aw-ad" data-size="..."></div>` を配置し、`ad-loader.js` を1回読み込むだけで動作します。

```html
<!-- PC横長バナー（728x90） -->
<div class="aw-ad" data-size="728x90"></div>

<!-- 汎用レクタングル（300x250） -->
<div class="aw-ad" data-size="300x250"></div>

<!-- スマホ横長バナー（320x100） -->
<div class="aw-ad" data-size="320x100"></div>

<!-- スクリプト読み込み（ページ内で1回だけ記述） -->
<script src="https://aw-anonymous-writer.github.io/ad/ad-loader.js" defer></script>
```

---

## 新しい広告を追加・管理する手順

1. **連番フォルダを作成**
   `items/` 内に次の番号のフォルダ（例：`items/3/`）を作成します。
2. **`info.json` を配置**
   作成したフォルダ内に `info.json` を作成し、`url`・`title`・`copy` を記述します。
3. **バナー画像を配置（任意）**
   同じフォルダ内に `728x90.png`、`300x250.png`、`320x100.png` を配置します。
   ※画像が未用意でも、`info.json` の内容からCSS仮バナーが自動生成されます。
4. **`meta.json` を更新**
   `totalCount` を新しい最大番号に更新してリポジトリにプッシュします。
   必要に応じて `priorityIds`（優先表示）や `disabledIds`（配信停止）を調整してください。

---

## 制作

- **制作者**：匿名の作家さん（Anonymous Writer）
- **公式サイト**：[物語の帰り道](https://aw-anonymous-writer.github.io/index.html)