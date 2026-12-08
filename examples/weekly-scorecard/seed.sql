-- Sample data for the weekly scorecard example: a made-up one-person software business.
-- Sixteen weeks of numbers ending in the current week, dated from today and aligned to Mondays, so the
-- scorecard always looks current. Every value is written out, so the tests can assert exact numbers.

INSERT INTO scorecard_boards (board_key, name, grain) VALUES ('[[board_key]]', '[[board_name]]', 'week');

INSERT INTO scorecard_metrics (board_key, metric_key, name, unit, currency, direction, target, target_kind, position) VALUES
  ('[[board_key]]', 'mrr', 'Monthly recurring revenue', 'currency', 'USD', 'up', 12000, 'at_least', 1),
  ('[[board_key]]', 'new-customers', 'New customers', 'number', NULL, 'up', 4, 'at_least', 2),
  ('[[board_key]]', 'churned-customers', 'Churned customers', 'number', NULL, 'down', 2, 'at_most', 3),
  ('[[board_key]]', 'qualified-leads', 'Qualified leads', 'number', NULL, 'up', 25, 'at_least', 4),
  ('[[board_key]]', 'website-visitors', 'Website visitors', 'number', NULL, 'up', NULL, NULL, 5),
  ('[[board_key]]', 'cash-in-bank', 'Cash in bank', 'currency', 'USD', 'up', 40000, 'at_least', 6),
  ('[[board_key]]', 'hours-billed', 'Hours billed', 'duration_hours', NULL, 'up', 30, 'at_least', 7),
  ('[[board_key]]', 'satisfaction', 'Customer satisfaction', 'percent', NULL, 'up', 90, 'at_least', 8);

-- One row per metric; vals[1] is fifteen weeks ago and vals[16] is the current week. NULL is a week nobody logged:
-- visitors six weeks ago (the analytics script was off), and this week's hours and satisfaction, not in yet.
CREATE TEMP TABLE seed (metric_key text, vals numeric[]);

INSERT INTO seed VALUES
  ('mrr', '{9360,9480,9480,9720,9960,10080,10320,10320,10680,10920,11160,11400,11400,11760,12080,12480}'),
  ('new-customers', '{2,3,1,3,4,2,4,3,5,4,3,5,4,6,4,5}'),
  ('churned-customers', '{1,0,2,1,1,0,1,2,0,1,1,0,1,0,1,2}'),
  ('qualified-leads', '{22,24,26,25,27,24,23,21,22,19,18,17,18,16,15,14}'),
  ('website-visitors', '{1420,1510,1480,1630,1710,1690,1840,1920,2010,NULL,1980,2140,2230,2190,2310,2380}'),
  ('cash-in-bank', '{38200,39400,37900,40100,41800,43200,42600,44900,46300,45100,47800,49200,46700,48900,50400,52150}'),
  ('hours-billed', '{26,28.5,24,30,31.5,27,32,29.5,33,30.5,28,34,31,32.5,33.5,NULL}'),
  ('satisfaction', '{84,85,85,86,88,87,88,89,90,89,91,90,92,91,93,NULL}');

INSERT INTO scorecard_values (board_key, metric_key, period_start, value)
SELECT '[[board_key]]', s.metric_key, date_trunc('week', current_date::timestamp)::date - (16 - t.week)::int * 7, t.value
FROM seed s
CROSS JOIN LATERAL unnest(s.vals) WITH ORDINALITY AS t(value, week)
WHERE t.value IS NOT NULL;

CREATE TEMP TABLE seed_notes (metric_key text, weeks_ago int, note text);

INSERT INTO seed_notes VALUES
  ('mrr', 4, 'Two customers moved to the annual plan'),
  ('mrr', 0, 'Juniper Bakery upgraded to the team plan'),
  ('qualified-leads', 6, 'Paused the newsletter sponsorship'),
  ('cash-in-bank', 3, 'Paid the annual insurance premium'),
  ('churned-customers', 0, 'Both said the price went up too fast'),
  ('website-visitors', 5, 'Analytics was off the week before, so that week has no number');

UPDATE scorecard_values v SET note = n.note
FROM seed_notes n
WHERE v.board_key = '[[board_key]]' AND v.metric_key = n.metric_key
  AND v.period_start = date_trunc('week', current_date::timestamp)::date - n.weeks_ago * 7;
