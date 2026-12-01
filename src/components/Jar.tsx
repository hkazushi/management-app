import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/Icon";
import { yen } from "@/lib/format";
import { JAR_YEN, fmtStamp, groupJar } from "@/lib/jar";
import { whoOf } from "@/lib/members";
import { undoJar } from "@/app/(app)/jar-actions";
import type { JarEntry, Member } from "@/types/database";

// 人ごとの貯まった分。大きく出すのは数（ポイント）で、金額は下に小さく添える。地の色はその人の色を薄くのせる
export function JarTotals({
  members,
  counts,
  unit,
  note,
}: {
  members: Member[];
  counts: Record<string, number>;
  unit: string;
  note?: (m: Member) => string | null; // 金額の下に添える一言
}) {
  return (
    <ul className="grid grid-cols-2 gap-3">
      {members.map((m) => {
        const n = counts[m.user_id] ?? 0;
        return (
          <li
            key={m.user_id}
            className="rounded-2xl border p-3.5 shadow-hard"
            style={{
              backgroundColor: `color-mix(in srgb, ${m.color} 15%, #FBF7EE)`,
              borderColor: `color-mix(in srgb, ${m.color} 40%, #FBF7EE)`,
            }}
          >
            <p className="flex items-center gap-1.5 text-xs font-bold text-ink/70">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: m.color }} />
              {m.name}
            </p>
            <p className="mt-1 text-ink">
              <span className="display text-[30px] leading-tight">{n}</span>
              <span className="ml-1 text-xs font-bold text-ink/70">{unit}</span>
            </p>
            <p className="text-[11px] font-bold text-ink/60">{yen(n * JAR_YEN)}</p>
            {note?.(m) && <p className="mt-1 text-[10px] font-bold leading-snug text-ink/50">{note(m)}</p>}
          </li>
        );
      })}
    </ul>
  );
}

// 最近の記録。自分が入れたものだけ取り消せる
export function JarHistory({
  members,
  entries,
  me,
  line,
}: {
  members: Member[];
  entries: JarEntry[];
  me: string | null;
  line: (e: JarEntry, who: string, by: string, n: number) => string; // 1行の文（n はまとめた数）
}) {
  if (entries.length === 0) return <p className="rounded-2xl border border-dashed border-line px-3 py-5 text-center text-sm text-muted">まだ記録がありません</p>;
  return (
    <ul className="space-y-2">
      {groupJar(entries).slice(0, 30).map(({ first: e, ids }) => {
        const who = whoOf(members, e.member_id);
        const by = whoOf(members, e.created_by);
        return (
          <li key={e.id} className="flex items-center gap-2.5 rounded-2xl border border-line bg-surface px-3 py-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: who.color }} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-ink">{line(e, who.name, by.name, ids.length)}</p>
              {e.memo && <p className="text-xs font-bold text-ink/70">{e.memo}</p>}
              <p className="text-[11px] text-muted">
                {fmtStamp(e.created_at)}
                {e.kind === "gas" && (e.paid_at ? "・入れた" : "・まだ入れていない")}
              </p>
            </div>
            <span className="display shrink-0 text-sm">+{yen(JAR_YEN * ids.length)}</span>
            {e.created_by === me && (
              <ActionForm action={undoJar.bind(null, ids)} confirmText="この記録を取り消しますか？">
                <button type="submit" aria-label="取り消す" className="p-1 text-faint hover:text-danger">
                  <Icon name="trash" size={15} />
                </button>
              </ActionForm>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function JarMissing({ file = "0016_jars.sql" }: { file?: string }) {
  return (
    <p className="card bg-danger p-4 text-sm font-bold text-white">
      データベースの準備が終わっていません。Supabase の SQL Editor で supabase/migrations/{file} を実行してください。
    </p>
  );
}
