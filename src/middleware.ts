import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

// 実行する場所は、画面と同じ Node.js の関数（ソウル）にしてある。
// 既定（エッジ）だと使う人に近い東京で動き、しばらく使われないと眠る。眠ったあとの1回目は、起きるのと
// ログイン確認の鍵を Supabase（ソウル）へ取りに行くので 2 秒ほどかかっていた。
// 定期実行はソウルから来るので、東京のエッジは起こせない。ここなら /warm の呼び出しで一緒に起こせる。
export const config = {
  runtime: "nodejs",
  matcher: [
    // 静的アセット・画像・favicon・マニフェスト・カレンダーの外部公開（api/ical）を除く全ルートで実行（アイコンは public/ の画像なので拡張子で除外される）
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|api/ical|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
