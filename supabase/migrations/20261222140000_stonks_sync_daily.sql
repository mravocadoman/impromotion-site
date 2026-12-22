-- stonksms -> CRM invoice sync once a day instead of every 10 minutes (Rihards, 2026-12-22).
-- stonks_pull() asks on one run and reads the answer on the next, so it runs twice, 5 minutes apart,
-- right after the n8n bank sync (08:00 Riga): 06:15 and 06:20 UTC.
select cron.alter_job((select jobid from cron.job where jobname = 'stonks-invoice-sync'), schedule := '15,20 6 * * *');
