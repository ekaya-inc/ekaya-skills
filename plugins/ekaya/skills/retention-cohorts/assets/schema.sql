-- Retention cohorts on Ekaya: who joined when, and the days each of them was active.
-- One set of tables holds every group being measured in the Project (customers, newsletter readers, players).
-- A group is the set of rows sharing a group_key; each Request that serves a group names that key as a literal, so
-- sharing one retention app never exposes another group's people.
-- What the Requests rely on:
--   A member belongs to the cohort of the period they joined in: a calendar month, or a week starting on Monday.
--   Period 0 is that joining period. A member counts as active in it by definition, with or without activity rows.
--   Activity is one row per member per day they did anything. The primary key makes the same day harmless to
--   record twice, so an integration can report as often as it likes.
-- Pass each statement below as its own entry to propose_project_database_migration. Statements are separated
-- by a blank line.

CREATE TABLE cohort_members (
  group_key text NOT NULL CHECK (group_key ~ '^[a-z0-9][a-z0-9_-]*$'),
  member_key text NOT NULL,
  joined_on date NOT NULL,
  segment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_key, member_key)
);

CREATE INDEX cohort_members_on_joined ON cohort_members (group_key, joined_on);

CREATE TABLE cohort_activity (
  group_key text NOT NULL,
  member_key text NOT NULL,
  active_on date NOT NULL,
  PRIMARY KEY (group_key, member_key, active_on),
  FOREIGN KEY (group_key, member_key) REFERENCES cohort_members (group_key, member_key) ON DELETE CASCADE
);

CREATE INDEX cohort_activity_on_day ON cohort_activity (group_key, active_on);
