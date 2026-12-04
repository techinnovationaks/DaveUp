-- 1. "How did you know about DaveUp?": asked once, optionally, on the payment
--    page, so DaveUp can measure its marketing channels and reward referrals.
--    Stored on the organization; only DaveUp staff read the totals.
ALTER TABLE church ADD COLUMN heard_about text
  CHECK (heard_about IS NULL OR heard_about IN (
    'referral','organization','whatsapp','facebook','instagram','tiktok','youtube',
    'x','linkedin','search','event','advert','other'));
-- Who referred them (name, phone, email or code), or what "other" was.
ALTER TABLE church ADD COLUMN heard_about_detail text CHECK (heard_about_detail IS NULL OR char_length(heard_about_detail) <= 200);
ALTER TABLE church ADD COLUMN heard_about_at timestamptz;

-- 2. Site visits: one row per page view, counted without cookies. The visitor
--    id is a random value the browser keeps (not tied to an account), so unique
--    visitors can be counted. Paths are stored without query strings. Only the
--    owner connection (staff console) reads or writes it.
CREATE TABLE page_view (
  id            bigserial PRIMARY KEY,
  created_at    timestamptz NOT NULL DEFAULT now(),
  path          text NOT NULL CHECK (char_length(path) BETWEEN 1 AND 300),
  visitor_id    text NOT NULL CHECK (char_length(visitor_id) BETWEEN 8 AND 64),
  referrer_host text CHECK (referrer_host IS NULL OR char_length(referrer_host) <= 200),
  utm_source    text CHECK (utm_source IS NULL OR char_length(utm_source) <= 100),
  signed_in     boolean NOT NULL DEFAULT false
);
CREATE INDEX page_view_created_idx ON page_view (created_at);
