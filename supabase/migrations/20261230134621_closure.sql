create extension if not exists pg_cron;
select cron.schedule('fitup-close-days','*/15 * * * *','select fitup_private.close_days()');
