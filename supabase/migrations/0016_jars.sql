-- ============================================================
-- 0016_jars.sql
-- 2つの貯金箱（良いこと貯金・ゲップオナラ貯金）。1行が1回ぶん（100円）。
--
-- 2人とも全部の行が見える（お金の画面とは別もの。相手に見えてよい）。
--   kind = 'good' … 相手にあげたポイント。member_id は「もらった人」。自分には入れられない
--   kind = 'gas'  … ゲップ・オナラ1回。member_id は「した人」。どちらが押してもよい
-- 消せるのは、その行を入れた本人だけ（押しまちがいの取り消し用）。書き換えはできない。
-- ============================================================

create table jar_entries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('good', 'gas')),
  member_id uuid not null references members(user_id) on delete cascade,
  memo text,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
create index on jar_entries (kind, member_id);
create index on jar_entries (kind, created_at desc);

alter table jar_entries enable row level security;

create policy "members read" on jar_entries for select using (is_member());
create policy "members add" on jar_entries for insert
  with check (is_member() and created_by = auth.uid() and (kind <> 'good' or member_id <> auth.uid()));
create policy "own delete" on jar_entries for delete using (created_by = auth.uid());
