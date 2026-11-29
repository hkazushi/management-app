-- ============================================================
-- 0017_jar_paid.sql
-- ゲップオナラ貯金：本物の貯金箱にお金を入れたかどうか。
--
-- paid_at が null の行は「まだ入れていない分」。入れたら画面の「完了」で時刻が入り、そこで初めて「貯まった分」に数える。
-- 行の書き換えは許していないので、完了は関数 settle_gas() だけが行う（paid_at 以外は変えられない）。
-- ============================================================

alter table jar_entries add column paid_at timestamptz;
create index on jar_entries (kind, member_id) where paid_at is null;

-- その人の「まだ入れていない分」を、まとめて入れたことにする。2人のどちらが押してもよい。戻り値は完了にした回数
create function settle_gas(p_member uuid) returns int
  language plpgsql security definer set search_path = public
  as $$
declare
  n int;
begin
  if not is_member() then
    raise exception 'not a member';
  end if;
  update jar_entries set paid_at = now()
    where kind = 'gas' and member_id = p_member and paid_at is null;
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function settle_gas(uuid) from public, anon;
grant execute on function settle_gas(uuid) to authenticated;
