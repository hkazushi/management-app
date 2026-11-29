import { createClient } from "@/lib/supabase/server";
import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/Icon";
import { JarHistory, JarMissing, JarTotals } from "@/components/Jar";
import { PageTitle, SectionTitle } from "@/components/PageTitle";
import { yen } from "@/lib/format";
import { JAR_YEN, loadJar } from "@/lib/jar";
import { currentUserId, getMembers } from "@/lib/members";
import { giveGood } from "../jar-actions";

// 良いこと貯金：相手が良いことをしたら1ポイントあげる。1ポイント 100 円。もらった分がその人の貯金になる。
export default async function GoodPage() {
  const supabase = await createClient();
  const [me, members] = await Promise.all([currentUserId(supabase), getMembers(supabase)]);
  const jar = await loadJar(supabase, "good", members);
  const partner = members.find((m) => m.user_id !== me);
  const mine = (me && jar.counts[me]) || 0;

  return (
    <section className="stagger space-y-5">
      <PageTitle title="良いこと貯金" label="GOOD THINGS" tone="bg-accent text-[#FAF4E4]">
        <p className="shrink-0 text-right text-[11px] font-bold leading-tight text-[#FAF4E4]/80">
          もらった分
          <span className="display block text-2xl text-sun">{yen(mine * JAR_YEN)}</span>
        </p>
      </PageTitle>

      {jar.error && <JarMissing />}

      {partner && (
        <ActionForm action={giveGood} cheer={`${partner.name}に1ポイント`} className="card space-y-2 p-4">
          <input name="memo" maxLength={100} placeholder="何がよかった？（書かなくてもOK）" className="input" />
          <button type="submit" className="btn-primary w-full !py-3.5 !text-base">
            <Icon name="star" size={18} />
            {partner.name}に1ポイントあげる
          </button>
          <p className="text-center text-[11px] font-bold text-muted">1ポイント = {yen(JAR_YEN)}</p>
        </ActionForm>
      )}

      <div className="space-y-3">
        <SectionTitle>貯まった分</SectionTitle>
        <JarTotals members={members} counts={jar.counts} unit="ポイント" />
      </div>

      <div className="space-y-3">
        <SectionTitle>最近の記録</SectionTitle>
        <JarHistory members={members} entries={jar.recent} me={me} line={(_e, who, by) => `${by} → ${who} に1ポイント`} />
      </div>
    </section>
  );
}
