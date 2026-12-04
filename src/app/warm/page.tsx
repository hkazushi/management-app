// サーバー（Vercel の関数）を眠らせないための、中身の無い画面。
// Supabase の定期実行（supabase/migrations/0019_keep_warm.sql）が数分おきにここを呼ぶ。
// しばらく誰も使わないと関数が眠り、次に開いたとき起こし直しで 1 秒以上待つことになるため。
// ほかの画面と同じ関数に入るよう、API ではなく「その場で作る画面」にしてある。データは読まない。ログインの確認もしない。
export const dynamic = "force-dynamic";

// この関数が起きた時刻。呼ぶたびに同じ値なら、眠らずに起きつづけている
const BOOT = new Date().toISOString();

export default function WarmPage() {
  return <p>ok {BOOT}</p>;
}
