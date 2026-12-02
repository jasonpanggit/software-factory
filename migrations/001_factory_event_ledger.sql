CREATE TABLE factory_project_streams (
  project_id text PRIMARY KEY,
  last_seq bigint NOT NULL DEFAULT 0 CHECK (last_seq >= 0)
);

CREATE TABLE factory_events (
  project_id text NOT NULL REFERENCES factory_project_streams (project_id),
  stream_seq bigint NOT NULL CHECK (stream_seq > 0),
  id text NOT NULL,
  source text NOT NULL,
  source_stream_id text NOT NULL,
  source_event_id text NOT NULL,
  type text NOT NULL,
  authority text NOT NULL CHECK (
    authority IN ('observation', 'receipt', 'domain_transition')
  ),
  occurred_at timestamptz NOT NULL,
  ingested_at timestamptz NOT NULL,
  event jsonb NOT NULL CHECK (jsonb_typeof(event) = 'object'),
  PRIMARY KEY (project_id, stream_seq),
  UNIQUE (project_id, id),
  UNIQUE (project_id, source, source_stream_id, source_event_id),
  CHECK (event ->> 'projectId' = project_id),
  CHECK (event ->> 'streamSeq' = stream_seq::text),
  CHECK (event ->> 'id' = id),
  CHECK (event ->> 'source' = source),
  CHECK (event ->> 'sourceStreamId' = source_stream_id),
  CHECK (event ->> 'sourceEventId' = source_event_id),
  CHECK (event ->> 'type' = type),
  CHECK (event ->> 'authority' = authority)
);

CREATE TABLE factory_event_outbox (
  project_id text NOT NULL,
  stream_seq bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  published_at timestamptz,
  PRIMARY KEY (project_id, stream_seq),
  FOREIGN KEY (project_id, stream_seq)
    REFERENCES factory_events (project_id, stream_seq)
);

CREATE FUNCTION prevent_factory_event_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'factory event rows are append-only';
  RETURN NULL;
END;
$$;

CREATE TRIGGER factory_events_reject_update_delete
  BEFORE UPDATE OR DELETE ON factory_events
  FOR EACH ROW EXECUTE FUNCTION prevent_factory_event_mutation();

CREATE TRIGGER factory_events_reject_truncate
  BEFORE TRUNCATE ON factory_events
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_factory_event_mutation();

CREATE INDEX factory_event_outbox_pending_idx
  ON factory_event_outbox (created_at, project_id, stream_seq)
  WHERE published_at IS NULL;
