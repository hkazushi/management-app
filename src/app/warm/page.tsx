// サーバー（Vercel の関数）と Supabase を眠らせないための、中身の無い画面。
// Supabase の定期実行（supabase/migrations/0019_keep_warm.sql）が数分おきにここを呼ぶ。
// しばらく誰も使わないと、関数だけでなく Supabase の窓口（データの API とログインの API）も
// 最初の1回が 1 秒以上かかるようになる。ここから両方を1回ずつ呼んで、起こしておく。
// ほかの画面と同じ関数に入るよう、API ではなく「その場で作る画面」にしてある。ログインの確認はしない。
import { BOOT } from "@/lib/boot";
import { refreshJwks } from "@/lib/supabase/jwks";

export const dynamic = "force-dynamic";


// Supabase を1回ずつ呼ぶ。ログインしていない立場で読むので、RLS により中身は返ってこない（返事の速さだけが目的）
async function ping(): Promise<string> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return "-";
  const t0 = Date.now();
  const opt = { cache: "no-store" as const, signal: AbortSignal.timeout(4000) };
  const res = await Promise.allSettled([
    fetch(`${url}/rest/v1/members?select=user_id&limit=1`, { ...opt, headers: { apikey: key, Authorization: `Bearer ${key}` } }).then((r) => r.status),
    // ログイン確認の鍵も取り直しておく（画面の側の控え。入口の側は middleware が自分で取り直す）
    refreshJwks().then(() => 200),
  ]);
  return `${res.map((r) => (r.status === "fulfilled" ? r.value : "x")).join("/")} ${Date.now() - t0}ms`;
}

export default async function WarmPage() {
  const db = await ping();
  return (
    <p>
      ok {BOOT} db {db}
    </p>
  );
}
