// ログイン確認（getClaims）で使う公開鍵の控え。
// supabase の部品は鍵を 10 分しか覚えていないので、しばらく使われないと次の1回で Supabase まで取りに行く（0.2〜0.8 秒）。
// 眠らせないための呼び出し（/warm）のたびにここで取り直して、getClaims に渡す。
// 鍵が替わって控えに無いときは、getClaims が自分で取りに行くので、古い控えのせいで入れなくなることはない。
type Jwks = NonNullable<NonNullable<Parameters<import("@supabase/supabase-js").SupabaseClient["auth"]["getClaims"]>[1]>["jwks"]>;

let cached: Jwks | undefined;
let cachedAt = 0;
// 取り直しが止まったまま古い鍵を信じつづけないよう、控えは1時間で捨てる
const MAX_AGE_MS = 60 * 60 * 1000;

// 鍵を取り直す。かかった時間（ミリ秒）を返す。失敗したら前の控えをそのまま使う
export async function refreshJwks(): Promise<number> {
  const t0 = Date.now();
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/.well-known/jwks.json`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const body = (await res.json()) as Jwks;
      if (Array.isArray(body?.keys) && body.keys.length > 0) {
        cached = body;
        cachedAt = Date.now();
      }
    }
  } catch {
    // 取れなくても困らない（getClaims が自分で取りに行く）
  }
  return Date.now() - t0;
}

// getClaims に渡す形。控えが無ければ undefined（getClaims がいつもどおり自分で取る）
export function claimsOptions(): { jwks: Jwks } | undefined {
  return cached && Date.now() - cachedAt < MAX_AGE_MS ? { jwks: cached } : undefined;
}
