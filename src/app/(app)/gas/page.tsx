import { createClient } from "@/lib/supabase/server";
import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/Icon";
import { JarHistory, JarMissing } from "@/components/Jar";
import { PageTitle, SectionTitle } from "@/components/PageTitle";
import { onColor } from "@/lib/colors";
import { yen } from "@/lib/format";
import { JAR_YEN, loadJar } from "@/lib/jar";
import { currentUserId, getMembers } from "@/lib/members";
import { addGas } from "../jar-actions";

// ゲップオナラ貯金：した人のボタンを押すと 100 円。どちらが押してもよい。貯まった分は2人の合計で出す。
export default async function GasPage() {
  const supabase = await createClient();
  const [me, members] = await Promise.all([currentUserId(supabase), getMembers(supabase)]);
  const jar = await loadJar(supabase, "gas", members);
  const total = Object.values(jar.counts).reduce((a, b) => a + b, 0);

  return (
    <section className="stagger space-y-5">
      <PageTitle title="ゲップオナラ貯金" label="OOPS JAR" tone="bg-primary text-[#FAF4E4]" mascot="manul" />

      {jar.error && <JarMissing />}

      <div className="card space-y-2.5 p-4">
        <p className="text-xs font-bold text-muted">した人のボタンを押す（1回 {yen(JAR_YEN)}）</p>
        <div className="grid grid-cols-2 gap-3">
          {members.map((m) => (
            <ActionForm key={m.user_id} action={addGas.bind(null, m.user_id)} cheer={`${m.name} +${yen(JAR_YEN)}`}>
              <button
                type="submit"
                className="flex w-full flex-col items-center gap-1 rounded-2xl border border-line py-4 text-base font-bold shadow-hard transition active:scale-[0.97]"
                style={{ background: m.color, color: onColor(m.color) }}
              >
                <Icon name="wind" size={24} />
                {m.name}
                <span className="display text-sm">+{yen(JAR_YEN)}</span>
              </button>
            </ActionForm>
          ))}
        </div>
      </div>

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
