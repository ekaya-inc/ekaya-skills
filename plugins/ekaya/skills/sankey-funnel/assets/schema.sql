-- Funnels on Ekaya: the ordered stages of a funnel, each person who entered it and the channel that brought
-- them, the stages they reached, and what each channel cost per month.
-- One set of tables holds every funnel in the Project. A funnel is the set of rows sharing a funnel_key; each
-- Request that serves a funnel names that key as a literal, so sharing one funnel's app never exposes another's.
-- Pass each statement below as its own entry to propose_project_database_migration. Statements are separated
-- by a blank line.

-- The stages in order. Entering the funnel is reaching the stage with the lowest position.
CREATE TABLE funnel_stages (
  funnel_key text NOT NULL CHECK (funnel_key ~ '^[a-z0-9][a-z0-9_-]*$'),
  stage_key text NOT NULL CHECK (stage_key ~ '^[a-z0-9][a-z0-9_-]*$'),
  name text NOT NULL,
  position integer NOT NULL,
  PRIMARY KEY (funnel_key, stage_key)
);

-- One row per person or lead who entered the funnel. subject is whatever identifies them to the caller (an
-- email, a name, an id from another tool) and is unique within the funnel, so recording the same person
-- twice never counts them twice.
CREATE TABLE funnel_journeys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  funnel_key text NOT NULL,
  subject text NOT NULL,
  channel text NOT NULL DEFAULT 'Unknown',
  campaign text,
  started_on date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (funnel_key, subject)
);

CREATE INDEX funnel_journeys_by_day ON funnel_journeys (funnel_key, started_on);

-- One row per stage a journey reached, at most once. Only the furthest stage has to be recorded: the reads
-- count a journey at every stage up to the furthest one it reached.
CREATE TABLE funnel_progress (
  journey_id uuid NOT NULL REFERENCES funnel_journeys (id) ON DELETE CASCADE,
  stage_key text NOT NULL,
  reached_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (journey_id, stage_key)
);

-- What a channel cost in one calendar month. month is the first day of that month. The reads spread a
-- month's amount evenly over its days, so a date range that covers part of a month takes that part of it.
CREATE TABLE funnel_spend (
  funnel_key text NOT NULL,
  channel text NOT NULL,
  month date NOT NULL CHECK (EXTRACT(day FROM month) = 1),
  amount numeric(14, 2) NOT NULL CHECK (amount >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (funnel_key, channel, month)
);
