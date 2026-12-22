-- Both reminder jobs run once a day (Rihards, 2026-12-22): 07:00 and 07:05 UTC (09:00 Riga).
select cron.alter_job((select jobid from cron.job where jobname = 'nudge-incomplete-profiles'), schedule := '0 7 * * *');
select cron.alter_job((select jobid from cron.job where jobname = 'ping-stale-inquiries'), schedule := '5 7 * * *');
