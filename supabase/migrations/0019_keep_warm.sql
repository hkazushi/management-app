-- ============================================================
-- 0019_keep_warm.sql
-- アプリのサーバー（Vercel の関数）を眠らせないように、3分おきに軽く呼ぶ。
--
-- しばらく誰も使わないと関数が眠り、次にアプリを開いたとき、起こし直しで 1 秒以上
-- 真っ白な画面で待つことになる。/warm は中身の無い画面で、データは読まない。
--
-- 止めるとき:  select cron.unschedule('keep-warm');
-- 動いているか: select * from cron.job_run_details order by start_time desc limit 5;
-- 本番の URL を変えたら、下の URL を変えた SQL を新しい番号で足す。
-- ============================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- 同じ名前で入れ直せるように、あれば先に消す
select cron.unschedule(jobid) from cron.job where jobname = 'keep-warm';

select cron.schedule(
  'keep-warm',
  '*/3 * * * *',
  $$select net.http_get('https://management-app-ruddy.vercel.app/warm')$$
);
