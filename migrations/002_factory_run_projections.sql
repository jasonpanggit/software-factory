CREATE TABLE factory_run_projections (
  project_id text NOT NULL REFERENCES factory_project_streams (project_id),
  run_id text NOT NULL,
  last_seq bigint NOT NULL DEFAULT 0 CHECK (last_seq >= 0),
  projection jsonb,
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (project_id, run_id),
  CHECK (
    (projection IS NULL AND last_seq = 0)
    OR (
      projection IS NOT NULL
      AND jsonb_typeof(projection) = 'object'
      AND COALESCE(projection ->> 'projectId' = project_id, false)
      AND COALESCE(projection ->> 'runId' = run_id, false)
      AND COALESCE(projection ->> 'lastStreamSeq' = last_seq::text, false)
    )
  )
);
