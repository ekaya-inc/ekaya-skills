-- Sample data for the customer retention example: an invented subscription product with three plans.
-- Nobody here is real. Dates are relative to today, so the newest cohort is always the current month.
-- There is no randomness: everything is arithmetic on a customer's rank within their plan and month, so any
-- finished cell of the monthly triangle can be worked out by hand:
--   seed_cohorts  one row per joining month: how many join, and a lift (newer months keep people a little better)
--   seed_plans    each plan's share of a month's customers, and its curve: the percent still active 1, 2, 3...
--                 months after joining
--   Of the n customers on a plan who joined in a month, the first floor(n * (percent + lift) / 100) by rank are
--   active k months later. So 30 Starter customers with no lift and 58 percent give 17 active after one month.


CREATE TEMP TABLE seed_cohorts (months_ago int, size int, lift int);

INSERT INTO seed_cohorts VALUES
  (9, 60, 0), (8, 70, 1), (7, 70, 3), (6, 80, 2), (5, 90, 4),
  (4, 90, 6), (3, 100, 5), (2, 110, 8), (1, 110, 7), (0, 120, 9);

CREATE TEMP TABLE seed_plans (ix int, segment text, share int, curve int[]);

INSERT INTO seed_plans VALUES
  (0, 'Starter', 50, '{58,46,39,34,31,28,26,25,24,23,22,21}'),
  (1, 'Plus', 30, '{72,62,55,50,46,43,41,39,38,37,36,35}'),
  (2, 'Pro', 20, '{86,79,74,70,67,65,63,62,61,60,59,58}');

-- One row per customer. They join on a day spread through the month. months_kept is how many months after the
-- joining month they stay; their last active day falls inside that final month (or within a week of joining for
-- those who never come back), and they show up every `cadence` days until then.
CREATE TEMP TABLE seed_members AS
SELECT 'cust-' || to_char(k.month_start, 'YYMM') || '-' || lower(k.segment) || '-' || lpad(k.rank::text, 3, '0') AS member_key,
       k.segment, k.joined_on, k.cadence,
       CASE WHEN k.months_kept = 0
            THEN LEAST(k.joined_on + (k.rank * 3) % 7, (k.month_start + interval '1 month' - interval '1 day')::date)
            ELSE (k.month_start + make_interval(months => k.months_kept))::date + (k.rank * 17 + 3) % 28
       END AS last_active_on
FROM (
  SELECT c.month_start, p.segment, r.rank,
         c.month_start + (r.rank * 11 + p.ix * 5) % 28 AS joined_on,
         (ARRAY[2, 3, 5, 8, 11, 17])[1 + (r.rank * 5 + p.ix) % 6] AS cadence,
         (SELECT count(*)::int FROM unnest(p.curve) AS pct WHERE r.rank <= (c.size * p.share / 100) * (pct + c.lift) / 100) AS months_kept
  FROM (SELECT s.size, s.lift, (date_trunc('month', current_date) - make_interval(months => s.months_ago))::date AS month_start FROM seed_cohorts s) c
  CROSS JOIN seed_plans p
  CROSS JOIN LATERAL generate_series(1, c.size * p.share / 100) AS r(rank)
) k;

INSERT INTO cohort_members (group_key, member_key, joined_on, segment)
SELECT '[[group_key]]', m.member_key, m.joined_on, m.segment
FROM seed_members m
WHERE m.joined_on <= current_date;

-- Daily activity: counting back from the last active day in steps of the customer's cadence, as far as the day
-- they joined, and never past today.
INSERT INTO cohort_activity (group_key, member_key, active_on)
SELECT '[[group_key]]', m.member_key, m.last_active_on - i.n * m.cadence
FROM seed_members m
CROSS JOIN LATERAL generate_series(0, (m.last_active_on - m.joined_on) / m.cadence) AS i(n)
WHERE m.joined_on <= current_date AND m.last_active_on - i.n * m.cadence <= current_date;
