import { createClient } from "@/lib/supabase/server";
import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/Icon";
import { JarHistory, JarMissing } from "@/components/Jar";
import { PageTitle, SectionTitle } from "@/components/PageTitle";
import { onColor } from "@/lib/colors";
import { yen } from "@/lib/format";
import { GOOD_CHOICES, JAR_YEN, loadJar } from "@/lib/jar";
import { currentUserId, getMembers } from "@/lib/members";
import { addGas, settleGas } from "../jar-actions";

// 悪いこと貯金：回数を選んで、した人のボタンを押すと、1回 100 円が「まだ入れていない分」に付く。
// 本物の貯金箱に入れて「完了」を押すと、「貯まった分」（2人の合計）に移る。
export default async function GasPage() {
  const supabase = await createClient();
  const [me, members] = await Promise.all([currentUserId(supabase), getMembers(supabase)]);
  const jar = await loadJar(supabase, "gas", members);
  const all = Object.values(jar.counts).reduce((a, b) => a + b, 0);
  const waiting = Object.values(jar.unpaid).reduce((a, b) => a + b, 0);
  const total = all - waiting; // 貯金箱に入れ終わった分
  const owing = members.filter((m) => (jar.unpaid[m.user_id] ?? 0) > 0);

  return (
    <section className="stagger space-y-5">
      <PageTitle title="悪いこと貯金" label="OOPS JAR" tone="bg-primary text-[#FAF4E4]" mascot="manul" />

      {jar.error && <JarMissing file="0017_jar_paid.sql" />}

      <ActionForm action={addGas} cheer="記録しました" className="card space-y-2.5 p-4">
        {/* 何回ぶん入れるか。押して選ぶ（最初は1） */}
        <div className="flex items-center gap-1.5" role="radiogroup" aria-label="回数">
          {GOOD_CHOICES.map((n) => (
            <label key={n} className="flex-1 cursor-pointer">
              <input type="radio" name="count" value={n} defaultChecked={n === 1} className="peer sr-only" />
              <span className="display block rounded-full border border-line bg-surface py-2 text-center text-base text-muted transition peer-checked:border-primary peer-checked:bg-primary peer-checked:text-sun">
                {n}
              </span>
            </label>
          ))}
          <span className="shrink-0 pl-0.5 text-[11px] font-bold text-muted">回</span>
        </div>
        <p className="text-xs font-bold text-muted">回数を選んで、した人のボタンを押す（1回 {yen(JAR_YEN)}）</p>
        <div className="grid grid-cols-2 gap-3">
          {members.map((m) => (
            <button
              key={m.user_id}
              type="submit"
              name="member"
              value={m.user_id}
              className="flex w-full flex-col items-center gap-1 rounded-2xl border border-line py-4 text-base font-bold shadow-hard transition active:scale-[0.97]"
              style={{ background: m.color, color: onColor(m.color) }}
            >
              <Icon name="imp" size={24} />
              {m.name}
            </button>
          ))}
        </div>
      </ActionForm>

      {owing.length > 0 && (
        <div className="space-y-3">
          <SectionTitle>まだ入れていない分</SectionTitle>
          <ul className="space-y-2">
            {owing.map((m) => {
              const n = jar.unpaid[m.user_id] ?? 0;
              return (
                <li key={m.user_id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-3.5 py-3 shadow-hard">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: m.color }} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-muted">
                      {m.name}・{n}回
                    </p>
                    <p className="display text-[22px] leading-tight text-ink">{yen(n * JAR_YEN)}</p>
                  </div>
                  <ActionForm
                    action={settleGas.bind(null, m.user_id)}
                    confirmText={`${m.name}の ${yen(n * JAR_YEN)} を貯金箱に入れましたか？`}
                    cheer="貯金箱に入りました"
                  >
                    <button type="submit" className="btn-primary !px-4 !py-2.5">
                      <Icon name="check" size={16} />
                      入れた・完了
                    </button>
                  </ActionForm>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="space-y-3">
        <SectionTitle>貯まった分</SectionTitle>
        {/* ここは人で分けず、2人の合計を1つで出す */}
        <div className="card flex items-end justify-between gap-3 p-4">
          <p className="text-xs font-bold text-muted">
            ふたりで
            <span className="display block text-[30px] leading-tight text-ink">{yen(total * JAR_YEN)}</span>
          </p>
          <p className="text-sm font-bold text-muted">{total}回</p>
        </div>
      </div>

      <div className="space-y-3">
        <SectionTitle>最近の記録</SectionTitle>
        <JarHistory
          members={members}
          entries={jar.recent}
          me={me}
          line={(e, who, by) => (e.member_id === e.created_by ? `${who}（自己申告）` : `${who}（${by}が記録）`)}
        />
      </div>
    </section>
  );
}
