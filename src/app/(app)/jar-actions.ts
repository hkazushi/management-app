"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { GOOD_MAX, loadClaims } from "@/lib/jar";
import { currentUserId, getMembers } from "@/lib/members";

// 良いこと貯金：相手にポイントをあげる（自分にはあげられない。DB 側でも止めている）。
// 1行が1ポイントなので、まとめてあげるときはその数だけ行を入れる。
// 1回の insert で入れた行は created_at が同じになり、記録の画面ではそれを1件にまとめて出す。
export async function giveGood(formData: FormData) {
  const supabase = await createClient();
  const [me, members] = await Promise.all([currentUserId(supabase), getMembers(supabase)]);
  const partner = members.find((m) => m.user_id !== me);
  if (!me || !partner) return;
  const memo = String(formData.get("memo") ?? "").trim().slice(0, 100) || null;
  const n = Math.min(GOOD_MAX, Math.max(1, Math.floor(Number(formData.get("points")) || 1)));
  await supabase.from("jar_entries").insert(Array.from({ length: n }, () => ({ kind: "good", member_id: partner.user_id, memo })));
  revalidatePath("/", "layout");
}

// 悪いこと貯金：した人に、選んだ回数ぶん足す。どちらが押してもよい。
// 押したボタン（name="member"）の値が、した人。まとめて入れた行は、記録の画面で1件にまとまる
export async function addGas(formData: FormData) {
  const supabase = await createClient();
  const members = await getMembers(supabase);
  const memberId = String(formData.get("member") ?? "");
  if (!members.some((m) => m.user_id === memberId)) return;
  const n = Math.min(GOOD_MAX, Math.max(1, Math.floor(Number(formData.get("count")) || 1)));
  await supabase.from("jar_entries").insert(Array.from({ length: n }, () => ({ kind: "gas", member_id: memberId })));
  revalidatePath("/", "layout");
}

// 悪いこと貯金：本物の貯金箱にお金を入れたら押す。その人の「まだ入れていない分」がまとめて完了になる
export async function settleGas(memberId: string) {
  const supabase = await createClient();
  await supabase.rpc("settle_gas", { p_member: memberId });
  revalidatePath("/", "layout");
}

// 押しまちがいの取り消し。自分が入れた行しか消えない（RLS）
export async function undoJar(ids: string[]) {
  if (ids.length === 0) return;
  const supabase = await createClient();
  await supabase.from("jar_entries").delete().in("id", ids);
  revalidatePath("/", "layout");
}

// 良いこと貯金：自分のポイントで請求を出す。使えるポイント（もらった − 使った − 承認待ち）を超える分は出せない
export async function requestClaim(formData: FormData) {
  const supabase = await createClient();
  const [me, members] = await Promise.all([currentUserId(supabase), getMembers(supabase)]);
  if (!me || !members.some((m) => m.user_id === me)) return;
  const points = Math.floor(Number(String(formData.get("points") ?? "").replace(/[^\d]/g, "")) || 0);
  if (points < 1) return;
  const [got, claims] = await Promise.all([
    supabase.from("jar_entries").select("id", { count: "exact", head: true }).eq("kind", "good").eq("member_id", me),
    loadClaims(supabase, members),
  ]);
  const free = (got.count ?? 0) - (claims.used[me] ?? 0) - (claims.held[me] ?? 0);
  if (claims.error || points > free) return;
  const memo = String(formData.get("memo") ?? "").trim().slice(0, 100) || null;
  await supabase.from("jar_claims").insert({ points, memo });
  revalidatePath("/", "layout");
}

// 相手の請求を承認・却下する（自分の請求は決められない。DB の関数で止めている）
export async function decideClaim(id: string, ok: boolean) {
  const supabase = await createClient();
  await supabase.rpc("decide_claim", { p_id: id, p_ok: ok });
  revalidatePath("/", "layout");
}

// 自分の承認待ちの請求を取り下げる
export async function cancelClaim(id: string) {
  const supabase = await createClient();
  await supabase.from("jar_claims").delete().eq("id", id);
  revalidatePath("/", "layout");
}
