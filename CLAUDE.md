# ふたり手帖

2人で使う個人用アプリ（予定・欲しいもの・お金）。
2026-11-25 に議事録アプリから作り替えた（フォルダ名は最初のアプリの名前のまま）。

**仕様は [spec.md](spec.md)、セットアップは [README.md](README.md) に詳しくある。**
ここには実装時に気をつけることを書く。

## 技術構成

- Next.js（App Router）+ TypeScript + Tailwind
- Supabase（PostgreSQL + Auth + **RLS**）
- Vercel ホスティング（GitHub `hkazushi/management-app` の `main` で自動デプロイ）
- AI は使っていない

---

## 変更後の検証（必須）

コードを変更したら、完了報告の前に必ず以下を順に実行し、すべて通ることを確認する。

1. `npx tsc --noEmit` … 型エラーの検出
2. `npm run lint` … Lint（設定は `.eslintrc.json`）
3. `npm run build` … ビルド通過

エラーが残っている状態で「完了しました」と報告しない。

---

## 実装時の注意

### 共有するものと、個人のものがある（RLS が2種類）

- **貯金箱**（`jar_entries`。良いこと貯金・悪いこと貯金）も2人で共有だが、ポリシーは操作ごとに分けてある（0016 を参照）。「お金」の画面とは別もの。
- **予定・欲しいもの**（`events` / `event_presets` / `wishes`）は2人で共有。ポリシーは `is_member()`（`members` に登録された人なら全部読み書きできる）。
- **お金**（`fixed_costs` / `fixed_payments` / `incomes` / `income_actuals` / `savings_goals` / `savings_entries` / `one_offs`）は個人ごと。
  ポリシーは `user_id = auth.uid()`。相手の行は返ってこない。

新しいテーブルを足すときは、どちらなのかを先に決める。お金に関するものを `is_member()` にすると相手に見えてしまう。
画面のコードでは絞り込みを書いていない（DB が本人の行しか返さない）ので、サービスキーで読む処理を足すときは自分で絞る。
「なぜかデータが0件で返る」「書き込めない」ときは、ログイン中のアカウントが `members` に入っているかを見る。

### マイグレーションは番号順に手動実行

`supabase/migrations/` の SQL を、**番号順**に Supabase の SQL Editor で実行する運用。
サービスキーでは DDL を流せないので、テーブルの追加・変更は必ず人が SQL Editor で実行する。

| ファイル | 内容 |
|---|---|
| `0001`〜`0007` | 以前のアプリ（案件管理・議事録・ログパス）のテーブル。今は使っていない |
| `0008_home.sql` | ふたり手帖のテーブル全部と `is_member()` |
| `0009_one_offs.sql` | 単発のお金（`one_offs`）。本人の行だけ |
| `0010_calendar_feed.sql` | カレンダーの外部公開（`calendar_feeds` と関数 `calendar_feed`） |
| `0011_external_events.sql` | TimeTree から読み取った予定（`external_events`）。画面からは読むだけ |
| `0012_external_author.sql` | `external_events` に、入れた人の名前と TimeTree 上の色を追加 |
| `0013_timetree_links.sql` | TimeTree に書き込んだ予定との対応表（`timetree_links`）。サービスキーだけが使う |
| `0014_external_delete.sql` | TimeTree の予定を消す依頼（`delete_requested_at`）と、くり返しの印（`recurring`） |
| `0015_wish_image.sql` | 欲しいものの写真（`wishes.image_url`） |
| `0016_jars.sql` | 2つの貯金箱（`jar_entries`）。2人とも見える。消せるのは入れた本人だけ |
| `0017_jar_paid.sql` | 悪いこと貯金の「入れた」印（`jar_entries.paid_at`）と、完了にする関数 `settle_gas()` |
| `0018_jar_claims.sql` | 良いこと貯金のポイントを使う請求（`jar_claims`）と、承認・却下する関数 `decide_claim()` |
| `0019_keep_warm.sql` | サーバーを眠らせないための定期実行（`pg_cron` で3分おきに `/warm` を呼ぶ） |

新しい SQL を追加するときは、既存ファイルを書き換えず**連番で追加**する。

### 日付は文字列で扱う

日付は `"YYYY-MM-DD"`、月は `"YYYY-MM"` の文字列のまま持ち回り、計算は `src/lib/format.ts` の関数で行う。
`new Date("2026-11-25")` を端末の時刻として読むと、タイムゾーンで1日ずれる。「今日」は必ず `todayJST()`。

### デザインの決まり

- 線は 1px の金がかった色（`border-line`）、影はごく薄く（`shadow-hard` 系。名前は以前の案の名残で、中身は薄い影）。太い黒枠・原色・絵文字は使わない。
- 見出しと金額は `.display`（明朝＋欧文セリフ）。深い色の面に置く文字は生成り（`text-[#FAF4E4]`）、強調は金（`text-sun`）。
- 色を足すときは `globals.css` の変数 → `tailwind.config.ts` の順にそろえる。予定に付けられる色は `src/lib/colors.ts`。
- 入力欄の文字は 16px 以上（それ未満だと iPhone が入力時に画面を拡大する）。
- 季節の飾りは `src/components/Season.tsx`。ふだんは CSS で隠してあり、`<html class="xmas">`（ほかに `shogatsu` / `sakura` / `tsuyu` / `natsu` / `aki`）のときだけ出る。
  期間を変えるときは同ファイルの `SEASONS`。新しい季節を足すときも、同じ「class で出し分ける」形にする。
  確かめるときは URL に `?season=sakura` のように付ける（日付に関係なくその季節になる）。
- 案内役の絵は `src/components/Meerkat.tsx`（`stand` / `peek`）と `src/components/Manul.tsx`（`sit` / `peek`）。手書きの SVG。

### 仕様変更は spec.md にも反映する

仕様に関わる変更を実装したら、**コードだけでなく spec.md も更新する**。

---

## 過去に実際に踏んだ罠

- **supabase-js に手書きの `Database` 型を渡すと結果が `never` になる**（2026-06）。
  `select` も `insert` も型が壊れる。クライアントは型引数なしで作り、結果を `as unknown as 型` でキャストする。
  `.single()` / `.maybeSingle()` の結果も同じ。
- **`select` の `defaultValue` はサーバー更新後も古い表示のまま残る**（2026-06）。
  値で `key` を付けて作り直させる（例: `<select key={value} defaultValue={value}>`）。
- **`@apply` は `/12` や `/[0.045]` のような透明度指定を解決できずビルドが落ちる**（2026-06）。
  `globals.css` のコンポーネントクラスでは、透明度つきの色は生の CSS で書く。JSX の className では使える。
- **Vercel の環境変数は、変更後に再デプロイしないと反映されない**（2026-06）。
  環境変数が無い状態でデプロイすると middleware が落ちて全ページ 500 になる。
- **`npm run lint` は ESLint の設定ファイルが無いと対話プロンプトで止まる**（2026-11）。`.eslintrc.json` を消さない。
- **zsh では未クォートの変数が単語分割されない**（2026-06）。
  `for f in $files` は1要素として回る。ファイル一括処理は `find -print0 | while read -d ''` を使う。`--include=*.tsx` もクォートが必要。
- **画面やルートを消したあと `npx tsc --noEmit` が `.next/types/...` の「モジュールが見つからない」で落ちる**（2026-11）。
  古いビルドの型が残っているだけ。`rm -rf .next` してからやり直す。
- **開発サーバーの起動中に `npm run build` をすると、開発サーバーが 500 や 404 を返すようになる**（2026-11）。
  どちらも `.next` に書くため。ビルドしたら開発サーバーを止めて `.next` を消し、起動し直す。
- **`.next` を消したあとの `npm run build` が、「Creating an optimized production build」のまま CPU 0% で止まることがある**（2026-12。5回起きた）。
  原因は `next/font/google` のフォントの取り寄せ。`.next/cache` に控えが無いと約600本を一斉に取りに行き、接続が全部待ち状態（SYN_SENT）のまま戻らないことがある。開発サーバーとは関係ない。
  確かめ方: `lsof -a -i -p <jest-worker の pid>` に `SYN_SENT` が並ぶ。止めてやり直しても続くときは、PR を作って Vercel のビルド（コミットの status）で確かめる。
  やり直すときは、前のコマンドに `rm -rf .next` が続いていないかを見る（後から走って、やり直し中のビルドの出力を消す）。ビルドは単独のコマンドで実行する。
- **`tailwind.config.ts` を変えても、起動中の開発サーバーに反映されないことがある**（2026-11）。
  影や色が古いまま見えたら、開発サーバーを止めて `.next` を消し、起動し直す。
- **PIN の数字を、仕様書・SQL のコメント・コミットメッセージに書かない**（2026-11）。
  リポジトリは GitHub に上がる。PIN は環境変数にだけ置き、文書では `APP_PIN` / `APP_PIN_2` と変数名で呼ぶ。
- **`onSubmit` だけで処理するフォームは、画面の準備（ハイドレーション）前に送信されると GET で送られ、入力内容が URL に載る**（2026-11）。
  サーバー処理を呼ぶフォームは `ActionForm`（React のフォームアクション）を使う。自前の `onSubmit` にするなら `method="post"` を付ける。
- **`supabase.auth.signOut()` は、既定でその人の全端末をログアウトさせる**（2026-11）。
  スマホで「ロック」を押すと PC 側も切れていた。押した端末だけにするには `signOut({ scope: "local" })`。
- **`src/middleware.ts` の対象になっているパスは、未ログインだと /login へ飛ばされる**（2026-11）。
  マニフェストのように、ログイン前に端末が取りに来るものは matcher から外す。
- **TimeTree には、外から予定を読み書きする公式の手段が無い**（2026-11 調べ）。
  公式 API（Connect App）は 2023-12-22 に終了。このアプリ → TimeTree は、iCal で公開して iPhone のカレンダー経由で
  TimeTree の「外部カレンダーの表示」に出す形にしている（`/api/ical/<token>.ics`）。
  TimeTree → このアプリは、このMacの `tools/timetree-sync.mjs` が非公式に読み取る（spec.md 7.1）。直したら `cp tools/timetree-sync.mjs ~/bin/timetree-sync`。
- **iPhone のホーム画面のアイコンは、`public/apple-touch-icon.png` に画像ファイルとして置く**（2026-11）。
  Next の `app/apple-icon.tsx`（動的に生成）にしたら、ホーム画面に追加したとき灰色の「ふ」（アイコンが取れないときの代用表示）になった。
  アイコンを変えたあとは、ホーム画面のアイコンをいったん消して追加し直さないと古いままになる。
- **`new URL(import.meta.url).pathname` は、日本語のパスが `%E3%82…` に化ける**（2026-11）。
  このリポジトリはフォルダ名が日本語なので、そのまま `fs` に渡すと ENOENT になる。`fileURLToPath(import.meta.url)` を使う。
- **zsh では `$urls` のような変数を引数に渡しても、改行や空白で分かれず1個の引数になる**（2026-11。上の単語分割と同じ罠）。
  複数の値をスクリプトに渡すときは、ファイルに書いてスクリプト側で読む。
- **Vercel の関数は、何も指定しないとアメリカ東部（iad1）で動く**（2026-12）。
  Supabase はソウル（ap-northeast-2）にあるので、画面を開くたびに日本 → アメリカ → ソウルと往復して、全体に遅かった。
  `vercel.json` の `regions` を `icn1`（ソウル）にしてある。消さない。Supabase を別の地域に移したら、ここも合わせる。
  確かめ方: `curl -sI <本番>/api/ical/x.ics | grep x-vercel-id` が `hnd1::icn1::…` になっていること。
- **しばらく使っていないあとの起動は、サーバー（Vercel の関数）が起きるまで真っ白な画面で 1 秒以上待つ**（2026-12）。
  起きている状態なら約 0.3 秒で出るので、コードやクエリを疑っても直らない。
  Supabase の定期実行（0019）が3分おきに `/warm` を呼んで眠らせないようにしている。`/warm` は API ではなく画面にしてある（ほかの画面と同じ関数に入れるため）。消さない。
  **middleware を既定のエッジに戻さない**（`src/middleware.ts` の `runtime: "nodejs"`）。エッジは使う人に近い東京で動き、ソウルから来る定期実行では起こせない。放置後の1回目は、起きるのと鍵を Supabase へ取りに行くので、最初の応答まで 2.3 秒かかっていた（Node.js の関数にして `/warm` も通すようにしたら 0.8 秒）。
  `getClaims()` の鍵は部品が 10 分しか覚えていないので、`/warm` のたびに自前で取り直して渡している（`src/lib/supabase/jwks.ts`）。
  「Supabase の窓口が眠る」は見立て違いだった（放置後に同時7本読んでも 0.4 秒）。
  調べるときは推測せず、印で切り分ける：各画面の `data-boot`（関数が起きた時刻）と、返事の `Server-Timing`（ログイン確認の時間と、入口が起きた時刻）。15分放置した1回目だけが遅いので、測る前に触らない。
  一度、作り置きの入口（`/start`）を先に出す形を試したが、逆に遅くなったのでやめた。
  作り置きのページも、しばらくアクセスが無いと初回は 0.6〜1.2 秒かかる（Vercel の手前のキャッシュから落ちる）うえ、ページの読み込みが1回増えるだけだった。
