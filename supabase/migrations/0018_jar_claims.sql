-- ============================================================
-- 0018_jar_claims.sql
-- 良いこと貯金：貯まったポイントを使うための請求。
--
-- 自分のポイントで請求を出し、相手が承認か却下をする。承認されたらその分のポイントが減る。
-- 承認待ちのあいだも、その分は使えないものとして数える（二重に請求できないように）。
-- 2人とも全部の行が見える。出せるのは自分の請求だけ。取り下げられるのは、自分の承認待ちだけ。
-- 承認・却下は関数 decide_claim() だけが行う（自分の請求は自分で決められない）。
-- ============================================================

create table jar_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references members(user_id) on delete cascade,  -- 請求した人
  points int not null check (points > 0),
  memo text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index on jar_claims (created_at desc);

alter table jar_claims enable row level security;

create policy "members read" on jar_claims for select using (is_member());
create policy "own request" on jar_claims for insert
  with check (is_member() and user_id = auth.uid() and status = 'pending' and decided_at is null);
create policy "own withdraw" on jar_claims for delete using (user_id = auth.uid() and status = 'pending');

-- 相手の請求を承認（true）か却下（false）にする。決められるのは承認待ちのものだけ
create function decide_claim(p_id uuid, p_ok boolean) returns boolean
  language plpgsql security definer set search_path = public
  as $$
declare
  n int;
begin
  if not is_member() then
    raise exception 'not a member';
  end if;
  update jar_claims
    set status = case when p_ok then 'approved' else 'rejected' end, decided_by = auth.uid(), decided_at = now()
    where id = p_id and status = 'pending' and user_id <> auth.uid();
  get diagnostics n = row_count;
  return n > 0;
end $$;

revoke all on function decide_claim(uuid, boolean) from public, anon;
grant execute on function decide_claim(uuid, boolean) to authenticated;
