-- Organization setup: what kind of organization it is (it sets the default
-- words used in setup, such as "department" and "cell"), and its departments.
-- A member's department stays the free text on membership; the department
-- list is what the organization offers when people join.

ALTER TABLE church ADD COLUMN org_type text NOT NULL DEFAULT 'church'
  CHECK (org_type IN ('church','campus','mentorship','apprenticeship'));

CREATE TABLE department (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  church_id  uuid NOT NULL REFERENCES church(id),
  name       text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  created_by uuid NOT NULL REFERENCES person(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX department_church_name_idx ON department (church_id, lower(name));

ALTER TABLE department ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON department
  USING (church_id = current_setting('app.church_id', true)::uuid)
  WITH CHECK (church_id = current_setting('app.church_id', true)::uuid);
GRANT SELECT, INSERT, DELETE ON department TO daveup_app;
