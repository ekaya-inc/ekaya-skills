-- Kanban boards on Ekaya: stages, cards and the activity on each card.
-- One set of tables holds every board in the Project. A board is the set of rows sharing a board_key; each Request
-- that serves a board names that key as a literal, so sharing one board's app never exposes another's.
-- Pass each statement below as its own entry to propose_project_database_migration. Statements are separated
-- by a blank line; a function body is one statement.

CREATE TABLE kanban_stages (
  board_key text NOT NULL CHECK (board_key ~ '^[a-z0-9][a-z0-9_-]*$'),
  stage_key text NOT NULL CHECK (stage_key ~ '^[a-z0-9][a-z0-9_-]*$'),
  name text NOT NULL,
  position integer NOT NULL,
  kind text NOT NULL DEFAULT 'open' CHECK (kind IN ('open', 'won', 'lost')),
  wip_limit integer CHECK (wip_limit > 0),
  PRIMARY KEY (board_key, stage_key)
);

CREATE TABLE kanban_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  board_key text NOT NULL,
  stage_key text NOT NULL,
  position double precision NOT NULL DEFAULT 1024,
  title text NOT NULL,
  subtitle text,
  amount numeric(14, 2),
  owner text,
  labels text[] NOT NULL DEFAULT '{}',
  details jsonb NOT NULL DEFAULT '{}',
  stage_entered_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  FOREIGN KEY (board_key, stage_key) REFERENCES kanban_stages (board_key, stage_key)
);

CREATE INDEX kanban_cards_on_board ON kanban_cards (board_key, stage_key, position) WHERE archived_at IS NULL;

CREATE TABLE kanban_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id uuid NOT NULL REFERENCES kanban_cards (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('note', 'call', 'email', 'meeting', 'task', 'stage')),
  body text,
  due_on date,
  done_at timestamptz,
  from_stage_key text,
  to_stage_key text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX kanban_activities_on_card ON kanban_activities (card_id, created_at DESC);

CREATE INDEX kanban_activities_open ON kanban_activities (card_id, due_on) WHERE done_at IS NULL AND due_on IS NOT NULL;

-- Every stage a card enters is recorded in the same transaction as the move, so the history cannot drift
-- from the board and a move stays a single Request. The entry is dated when the card entered the stage, so an
-- import that carries the real date keeps a true history.
CREATE FUNCTION kanban_record_stage() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  entered timestamptz;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO kanban_activities (card_id, kind, to_stage_key, done_at, created_at)
    VALUES (NEW.id, 'stage', NEW.stage_key, NEW.stage_entered_at, NEW.stage_entered_at);
  ELSIF NEW.stage_key IS DISTINCT FROM OLD.stage_key THEN
    entered := CASE WHEN NEW.stage_entered_at IS DISTINCT FROM OLD.stage_entered_at THEN NEW.stage_entered_at ELSE now() END;
    INSERT INTO kanban_activities (card_id, kind, from_stage_key, to_stage_key, done_at, created_at)
    VALUES (NEW.id, 'stage', OLD.stage_key, NEW.stage_key, entered, entered);
  END IF;
  RETURN NULL;
END
$$;

CREATE TRIGGER kanban_cards_record_stage
  AFTER INSERT OR UPDATE OF stage_key ON kanban_cards
  FOR EACH ROW EXECUTE FUNCTION kanban_record_stage();
