"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { GOOD_MAX } from "@/lib/jar";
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

// ゲップオナラ貯金：した人に1回ぶん足す。どちらが押してもよい
export async function addGas(memberId: string) {
  const supabase = await createClient();
  const members = await getMembers(supabase);
  if (!members.some((m) => m.user_id === memberId)) return;
  await supabase.from("jar_entries").insert({ kind: "gas", member_id: memberId });
  revalidatePath("/", "layout");
}

// ゲップオナラ貯金：本物の貯金箱にお金を入れたら押す。その人の「まだ入れていない分」がまとめて完了になる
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
