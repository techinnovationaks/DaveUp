-- When a person agreed to the Terms and Conditions and Privacy Policy (the
-- checkbox at sign-up or when registering an organization). Additive only.
ALTER TABLE person ADD COLUMN terms_accepted_at timestamptz;
