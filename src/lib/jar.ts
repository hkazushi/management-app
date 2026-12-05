import type { SupabaseClient } from "@supabase/supabase-js";
import type { JarClaim, JarEntry, Member } from "@/types/database";

// 2つの貯金箱（良いこと貯金・悪いこと貯金）。1回が 100 円
export const JAR_YEN = 100;
export type JarKind = "good" | "gas";
// 1回の操作で入れられる数の上限（良いことのポイント・悪いことの回数）。1行が1つぶんなので、打ちまちがいで行が増えすぎないようにする
export const JAR_MAX = 50;
// 画面から送られてきた数を、1〜JAR_MAX の整数にする（空や数字以外は 1）
export function jarCount(v: FormDataEntryValue | null): number {
  const n = Math.floor(Number(String(v ?? "").replace(/[^\d]/g, "")) || 1);
  return Math.min(JAR_MAX, Math.max(1, n));
}

export type JarData = {
  counts: Record<string, number>; // 人ごとの回数（user_id → 回数）
  unpaid: Record<string, number>; // 人ごとの「まだ入れていない」回数（悪いこと貯金だけ。ほかは 0）
  recent: JarEntry[]; // 新しい順の記録
  error: boolean; // テーブルがまだ無いなど
};

// 人ごとの回数と、最近の記録を読む。回数は DB に数えさせる（行が増えても全部は読まない）
export async function loadJar(supabase: SupabaseClient, kind: JarKind, members: Member[]): Promise<JarData> {
  const gas = kind === "gas";
  const [recentRes, ...countRes] = await Promise.all([
    supabase
      .from("jar_entries")
      .select(gas ? "id,kind,member_id,memo,created_by,created_at,paid_at" : "id,kind,member_id,memo,created_by,created_at")
      .eq("kind", kind)
      .order("created_at", { ascending: false })
      .limit(300), // まとめて入れた分（最大 JAR_MAX 行）が途中で切れないよう、多めに読む
    ...members.map((m) =>
      supabase.from("jar_entries").select("id", { count: "exact", head: true }).eq("kind", kind).eq("member_id", m.user_id),
    ),
    // 悪いこと貯金は、まだ貯金箱に入れていない分も人ごとに数える
    ...(gas
      ? members.map((m) =>
          supabase
            .from("jar_entries")
            .select("id", { count: "exact", head: true })
            .eq("kind", kind)
            .eq("member_id", m.user_id)
            .is("paid_at", null),
        )
      : []),
  ]);
  const counts: Record<string, number> = {};
  const unpaid: Record<string, number> = {};
  members.forEach((m, i) => {
    counts[m.user_id] = countRes[i]?.count ?? 0;
    unpaid[m.user_id] = gas ? (countRes[members.length + i]?.count ?? 0) : 0;
  });
  return {
    counts,
    unpaid,
    recent: (recentRes.data as unknown as JarEntry[] | null) ?? [],
    error: !!recentRes.error,
  };
}

// まとめて入れた行（入れた人・相手・時刻が同じ）を1件にする。並びは新しい順のまま
export type JarGroup = { first: JarEntry; ids: string[] };
export function groupJar(entries: JarEntry[]): JarGroup[] {
  const out: JarGroup[] = [];
  const at = new Map<string, JarGroup>();
  for (const e of entries) {
    const key = `${e.created_by}|${e.member_id}|${e.created_at}`;
    const g = at.get(key);
    if (g) g.ids.push(e.id);
    else {
      const ng = { first: e, ids: [e.id] };
      at.set(key, ng);
      out.push(ng);
    }
  }
  return out;
}

// 記録の日時を「11/29 21:05」の形で出す（日本時間）
export function fmtStamp(ts: string): string {
  return new Date(ts).toLocaleString("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// 良いこと貯金の請求を読み、人ごとの「使ったポイント」と「承認待ちのポイント」を数える
export type ClaimData = {
  claims: JarClaim[]; // 新しい順
  used: Record<string, number>; // 承認された分
  held: Record<string, number>; // 承認待ちの分（まだ減っていないが、使えない）
  error: boolean;
};
export async function loadClaims(supabase: SupabaseClient, members: Member[]): Promise<ClaimData> {
  const { data, error } = await supabase
    .from("jar_claims")
    .select("id,user_id,points,memo,status,decided_at,created_at")
    .order("created_at", { ascending: false });
  const claims = (data as unknown as JarClaim[] | null) ?? [];
  const used: Record<string, number> = {};
  const held: Record<string, number> = {};
  for (const m of members) {
    used[m.user_id] = 0;
    held[m.user_id] = 0;
  }
  for (const c of claims) {
    if (c.status === "approved") used[c.user_id] = (used[c.user_id] ?? 0) + c.points;
    if (c.status === "pending") held[c.user_id] = (held[c.user_id] ?? 0) + c.points;
  }
  return { claims, used, held, error: !!error };
}
