-- Scorecards on Ekaya: a scorecard, the metrics on it and the number logged for each metric in each period.
-- One set of tables holds every scorecard in the Project. A scorecard is a row in scorecard_boards; each Request
-- that serves a scorecard names that row's key as a literal, so sharing one scorecard's app never exposes another's.
-- Pass each statement below as its own entry to propose_project_database_migration. Statements are separated
-- by a blank line; a function body is one statement.

-- grain is how often the numbers are logged: every week (periods start on Monday) or every month.
CREATE TABLE scorecard_boards (
  board_key text PRIMARY KEY,
  name text NOT NULL,
  grain text NOT NULL DEFAULT 'week' CHECK (grain IN ('week', 'month')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- direction says which way is good: 'up' for revenue, 'down' for churn. A target is optional and is met
-- 'at_least' or 'at_most'. A percent metric holds percentage points (92 means 92%), duration_hours holds hours,
-- and a currency metric holds an amount in its own currency code: what a person types is what is stored.
CREATE TABLE scorecard_metrics (
  board_key text NOT NULL REFERENCES scorecard_boards (board_key) ON DELETE CASCADE,
  metric_key text NOT NULL CHECK (metric_key <> ''),
  name text NOT NULL,
  unit text NOT NULL DEFAULT 'number' CHECK (unit IN ('number', 'currency', 'percent', 'duration_hours')),
  currency text CHECK (currency ~ '^[A-Z]{3}$'),
  direction text NOT NULL DEFAULT 'up' CHECK (direction IN ('up', 'down')),
  target numeric,
  target_kind text CHECK (target_kind IN ('at_least', 'at_most')),
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  PRIMARY KEY (board_key, metric_key),
  CHECK ((unit = 'currency') = (currency IS NOT NULL)),
  CHECK ((target IS NULL) = (target_kind IS NULL))
);

-- One number per metric and period. A period nobody logged has no row: the scorecard shows a gap, never a zero.
CREATE TABLE scorecard_values (
  board_key text NOT NULL,
  metric_key text NOT NULL,
  period_start date NOT NULL,
  value numeric NOT NULL,
  note text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (board_key, metric_key, period_start),
  FOREIGN KEY (board_key, metric_key) REFERENCES scorecard_metrics (board_key, metric_key) ON DELETE CASCADE
);

-- Whoever writes a number (the app, an assistant, an import), period_start is stored as the first day of its
-- week or month, so a date in the middle of a week can never become a second, stray number for that week.
CREATE FUNCTION scorecard_align_period() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  SELECT date_trunc(b.grain, NEW.period_start::timestamp)::date INTO STRICT NEW.period_start
  FROM scorecard_boards b
  WHERE b.board_key = NEW.board_key;
  RETURN NEW;
END
$$;

CREATE TRIGGER scorecard_values_align_period
  BEFORE INSERT OR UPDATE OF period_start, board_key ON scorecard_values
  FOR EACH ROW EXECUTE FUNCTION scorecard_align_period();
