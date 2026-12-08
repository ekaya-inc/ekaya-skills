-- Planning calendars on Ekaya: the categories and statuses of each calendar, and the dated items on it.
-- One set of tables holds every calendar in the Project. A calendar is the set of rows sharing a calendar_key;
-- each Request that serves a calendar names that key as a literal, so sharing one calendar's app never exposes
-- another's.
-- Pass each statement below as its own entry to propose_project_database_migration. Statements are separated
-- by a blank line.

-- What kind of thing an item is: for a content calendar, the channel. The first eight, by position, each get a
-- color of their own.
CREATE TABLE calendar_categories (
  calendar_key text NOT NULL CHECK (calendar_key ~ '^[a-z0-9][a-z0-9_-]*$'),
  category_key text NOT NULL CHECK (category_key ~ '^[a-z0-9][a-z0-9_-]*$'),
  name text NOT NULL,
  position integer NOT NULL,
  PRIMARY KEY (calendar_key, category_key)
);

-- The steps an item moves through. kind says what a step means: still to do, done, or given up on. An item
-- whose day has passed while its status is still 'open' is overdue.
CREATE TABLE calendar_statuses (
  calendar_key text NOT NULL CHECK (calendar_key ~ '^[a-z0-9][a-z0-9_-]*$'),
  status_key text NOT NULL CHECK (status_key ~ '^[a-z0-9][a-z0-9_-]*$'),
  name text NOT NULL,
  position integer NOT NULL,
  kind text NOT NULL DEFAULT 'open' CHECK (kind IN ('open', 'done', 'dropped')),
  PRIMARY KEY (calendar_key, status_key)
);

CREATE TABLE calendar_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  calendar_key text NOT NULL,
  title text NOT NULL CHECK (btrim(title) <> ''),
  on_date date NOT NULL,
  category_key text NOT NULL,
  status_key text NOT NULL,
  notes text,
  url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  FOREIGN KEY (calendar_key, category_key) REFERENCES calendar_categories (calendar_key, category_key),
  FOREIGN KEY (calendar_key, status_key) REFERENCES calendar_statuses (calendar_key, status_key)
);

CREATE INDEX calendar_items_by_day ON calendar_items (calendar_key, on_date) WHERE archived_at IS NULL;
