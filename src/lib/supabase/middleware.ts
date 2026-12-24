import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type CookieToSet = { name: string; value: string; options: CookieOptions };

// この処理（入口の確認）が起きた時刻。遅さを調べるために、返事の Server-Timing に載せる
const MW_BOOT = new Date().toISOString();

// 全リクエストで Supabase セッションを更新し、未ログインなら /login へ誘導する。
// （PIN ゲートでサインインすると本物のセッション Cookie が立ち、以降ここを通過できる）
export async function updateSession(request: NextRequest) {
  // 眠らせないための呼び出し（/warm）。ログインは確かめずに通す。
  // ここを通すこと自体が目的（この処理を起こしておく）。あわせて、ログイン確認で使う鍵の取り先へ1回つないでおく。
  if (request.nextUrl.pathname === "/warm") {
    const t0 = Date.now();
    await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/.well-known/jwks.json`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    }).catch(() => null);
    const res = NextResponse.next({ request });
    res.headers.set("Server-Timing", `claims;dur=${Date.now() - t0}, mw;desc="${MW_BOOT}"`);
    return res;
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // getClaims() は、セッションの署名をこの場で検証する（公開鍵は一度取ったら使い回す）。
  // getUser() と違って毎回 Supabase まで往復しないので速い。期限切れのときは中で更新される。
  // 署名を確かめない getSession() の結果は信用しないこと。間に処理を挟まないこと。
  const t0 = Date.now();
  const { data } = await supabase.auth.getClaims();
  const claimsMs = Date.now() - t0;
  const user = data?.claims ?? null;

  const path = request.nextUrl.pathname;
  const isAuthRoute = path.startsWith("/login");

  if (!user && !isAuthRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // ログイン済みで /login を開いたら Today へ
  if (user && isAuthRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  // ログインの確認にかかった時間と、この処理が起きた時刻（遅さを調べるため。中身に関わる情報は載せない）
  supabaseResponse.headers.set("Server-Timing", `claims;dur=${claimsMs}, mw;desc="${MW_BOOT}"`);
  return supabaseResponse;
}
