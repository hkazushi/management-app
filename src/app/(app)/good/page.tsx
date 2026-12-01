import { createClient } from "@/lib/supabase/server";
import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/Icon";
import { JarHistory, JarMissing, JarTotals } from "@/components/Jar";
import { PageTitle, SectionTitle } from "@/components/PageTitle";
import { yen } from "@/lib/format";
import { GOOD_CHOICES, JAR_YEN, fmtStamp, loadClaims, loadJar } from "@/lib/jar";
import { currentUserId, getMembers, whoOf } from "@/lib/members";
import { cancelClaim, decideClaim, giveGood, requestClaim } from "../jar-actions";

const STATUS = { pending: "承認待ち", approved: "承認", rejected: "却下" } as const;

// 良いこと貯金：相手が良いことをしたらポイントをあげる。1ポイント 100 円。
// 貯まったポイントは請求にして使う。相手が承認したら、その分が減る。
export default async function GoodPage() {
  const supabase = await createClient();
  const [me, members] = await Promise.all([currentUserId(supabase), getMembers(supabase)]);
  const [jar, cl] = await Promise.all([loadJar(supabase, "good", members), loadClaims(supabase, members)]);
  const partner = members.find((m) => m.user_id !== me);

  // 使えるポイント = もらった − 使った（承認された）− 承認待ち
  const free: Record<string, number> = {};
  for (const m of members) free[m.user_id] = (jar.counts[m.user_id] ?? 0) - (cl.used[m.user_id] ?? 0) - (cl.held[m.user_id] ?? 0);
  const mine = (me && free[me]) || 0;

  const inbox = cl.claims.filter((c) => c.status === "pending" && c.user_id !== me); // 相手から届いている
  const waiting = cl.claims.filter((c) => c.status === "pending" && c.user_id === me); // 自分が出して待っている
  const decided = cl.claims.filter((c) => c.status !== "pending").slice(0, 20);
  const pt = (n: number) => `${n}ポイント（${yen(n * JAR_YEN)}）`;

  return (
    <section className="stagger space-y-5">
      <PageTitle title="良いこと貯金" label="GOOD THINGS" tone="bg-accent text-[#FAF4E4]">
        <p className="shrink-0 text-right text-[11px] font-bold leading-tight text-[#FAF4E4]/80">
          使える分
          <span className="display block text-2xl text-sun">
            {mine}
            <span className="ml-1 text-xs">ポイント</span>
          </span>
        </p>
      </PageTitle>

      {jar.error && <JarMissing />}
      {!jar.error && cl.error && <JarMissing file="0018_jar_claims.sql" />}

      {/* 相手から届いた請求。いちばん上に出す */}
      {inbox.length > 0 && (
        <div className="space-y-3">
          <SectionTitle>届いている請求</SectionTitle>
          <ul className="space-y-2">
            {inbox.map((c) => {
              const who = whoOf(members, c.user_id);
              return (
                <li key={c.id} className="card space-y-2.5 border-sun p-3.5">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: who.color }} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-muted">
                        {who.name}から・{fmtStamp(c.created_at)}
                      </p>
                      <p className="display text-[20px] leading-tight text-ink">{pt(c.points)}</p>
                      {c.memo && <p className="mt-0.5 text-sm font-bold text-ink/80">{c.memo}</p>}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <ActionForm action={decideClaim.bind(null, c.id, false)} confirmText="この請求を却下しますか？">
                      <button type="submit" className="btn-ghost w-full">
                        却下
                      </button>
                    </ActionForm>
                    <ActionForm
                      action={decideClaim.bind(null, c.id, true)}
                      confirmText={`${who.name}の ${pt(c.points)} を承認しますか？`}
                      cheer="承認しました"
                    >
                      <button type="submit" className="btn-primary w-full">
                        <Icon name="check" size={16} />
                        承認
                      </button>
                    </ActionForm>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {partner && (
        <ActionForm action={giveGood} cheer={`${partner.name}にポイントをあげました`} className="card space-y-2 p-4">
          <input name="memo" maxLength={100} placeholder="何がよかった？（書かなくてもOK）" className="input" />
          {/* 何ポイントあげるか。押して選ぶ（最初は1） */}
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label="ポイント">
            {GOOD_CHOICES.map((n) => (
              <label key={n} className="flex-1 cursor-pointer">
                <input type="radio" name="points" value={n} defaultChecked={n === 1} className="peer sr-only" />
                <span className="display block rounded-full border border-line bg-surface py-2 text-center text-base text-muted transition peer-checked:border-primary peer-checked:bg-primary peer-checked:text-sun">
                  {n}
                </span>
              </label>
            ))}
            <span className="shrink-0 pl-0.5 text-[11px] font-bold text-muted">ポイント</span>
          </div>
          <button type="submit" className="btn-primary w-full !py-3.5 !text-base">
            <Icon name="star" size={18} />
            {partner.name}にあげる
          </button>
          <p className="text-center text-[11px] font-bold text-muted">1ポイント = {yen(JAR_YEN)}</p>
        </ActionForm>
      )}

      <div className="space-y-3">
        <SectionTitle>貯まった分</SectionTitle>
        <JarTotals
          members={members}
          counts={free}
          unit="ポイント"
          note={(m) => {
            const used = cl.used[m.user_id] ?? 0;
            const held = cl.held[m.user_id] ?? 0;
            if (!used && !held) return null;
            return [`もらった ${jar.counts[m.user_id] ?? 0}`, used ? `使った ${used}` : "", held ? `承認待ち ${held}` : ""].filter(Boolean).join("・");
          }}
        />
      </div>

      {/* 自分のポイントを使う */}
      {partner && !cl.error && (
        <div className="space-y-3">
          <SectionTitle>ポイントを使う</SectionTitle>
          {mine > 0 ? (
            <ActionForm action={requestClaim} cheer="請求を出しました" className="card space-y-2 p-4">
              <p className="text-xs font-bold text-muted">
                請求を出すと、{partner.name}が承認か却下をします。使えるのは {mine} ポイントまで。
              </p>
              <div className="flex items-center gap-2">
                <input
                  name="points"
                  type="number"
                  required
                  min={1}
                  max={mine}
                  defaultValue={mine}
                  inputMode="numeric"
                  aria-label="使うポイント"
                  className="input !w-24 text-center"
                />
                <span className="text-sm font-bold text-muted">ポイント</span>
              </div>
              <input name="memo" maxLength={100} placeholder="何に使う？（書かなくてもOK）" className="input" />
              <button type="submit" className="btn-primary w-full !py-3">
                <Icon name="doc" size={16} />
                {partner.name}に請求する
              </button>
            </ActionForm>
          ) : (
            <p className="rounded-2xl border border-dashed border-line px-3 py-5 text-center text-sm text-muted">
              使えるポイントがまだありません
            </p>
          )}

          {waiting.length > 0 && (
            <ul className="space-y-2">
              {waiting.map((c) => (
                <li key={c.id} className="flex items-center gap-2.5 rounded-2xl border border-line bg-surface px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-ink">{pt(c.points)}</p>
                    {c.memo && <p className="text-xs font-bold text-ink/70">{c.memo}</p>}
                    <p className="text-[11px] text-muted">{fmtStamp(c.created_at)}・承認待ち</p>
                  </div>
                  <ActionForm action={cancelClaim.bind(null, c.id)} confirmText="この請求を取り下げますか？">
                    <button type="submit" className="rounded-full border border-line px-3 py-1.5 text-xs font-bold text-muted">
                      取り下げる
                    </button>
                  </ActionForm>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {decided.length > 0 && (
        <details className="space-y-2">
          <summary className="display cursor-pointer text-sm text-muted">請求の記録（{decided.length}）</summary>
          <ul className="mt-2 space-y-2">
            {decided.map((c) => {
              const who = whoOf(members, c.user_id);
              return (
                <li key={c.id} className="flex items-center gap-2.5 rounded-2xl border border-line bg-surface px-3 py-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: who.color }} />
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-bold ${c.status === "approved" ? "text-ink" : "text-muted line-through"}`}>
                      {who.name}・{pt(c.points)}
                    </p>
                    {c.memo && <p className="text-xs font-bold text-ink/70">{c.memo}</p>}
                    <p className="text-[11px] text-muted">{fmtStamp(c.decided_at ?? c.created_at)}</p>
                  </div>
                  <span
                    className={`chip shrink-0 border ${c.status === "approved" ? "border-primary bg-primary text-[#FAF4E4]" : "border-line bg-surface text-muted"}`}
                  >
                    {STATUS[c.status]}
                  </span>
                </li>
              );
            })}
          </ul>
        </details>
      )}

      <div className="space-y-3">
        <SectionTitle>もらった記録</SectionTitle>
        <JarHistory members={members} entries={jar.recent} me={me} line={(_e, who, by, n) => `${by} → ${who} に${n}ポイント`} />
      </div>
    </section>
  );
}
