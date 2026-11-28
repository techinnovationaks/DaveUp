-- Coupon codes (made by DaveUp staff) and the organization's contact email.
--
-- A coupon takes a percentage or a Naira amount off, either the first payment
-- only or a number of monthly or yearly payments, until it expires or reaches
-- its usage limit. Each organization can use a code once. Owner connection only.

ALTER TABLE church ADD COLUMN contact_email text CHECK (contact_email IS NULL OR char_length(contact_email) <= 200);

CREATE TABLE coupon (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code             text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9-]{3,32}$'),
  kind             text NOT NULL CHECK (kind IN ('percent','amount')),
  -- percent: 1 to 100. amount: kobo off each discounted payment.
  value            integer NOT NULL CHECK (value > 0),
  -- How many payments it discounts: 1 = the first payment only.
  payments         integer NOT NULL DEFAULT 1 CHECK (payments BETWEEN 1 AND 36),
  expires_at       timestamptz,
  max_redemptions  integer CHECK (max_redemptions IS NULL OR max_redemptions > 0),
  redemptions      integer NOT NULL DEFAULT 0,
  active           boolean NOT NULL DEFAULT true,
  note             text CHECK (note IS NULL OR char_length(note) <= 200),
  created_by       uuid REFERENCES person(id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  CHECK (kind <> 'percent' OR value <= 100)
);

CREATE TABLE coupon_redemption (
  coupon_id  uuid NOT NULL REFERENCES coupon(id),
  church_id  uuid NOT NULL REFERENCES church(id),
  payment_id uuid NOT NULL REFERENCES billing_payment(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (coupon_id, church_id)
);

-- The coupon a subscription is still using, and how many more payments it discounts.
ALTER TABLE church_billing ADD COLUMN coupon_id uuid REFERENCES coupon(id);
ALTER TABLE church_billing ADD COLUMN coupon_payments_left integer NOT NULL DEFAULT 0;

ALTER TABLE billing_payment ADD COLUMN coupon_id uuid REFERENCES coupon(id);
ALTER TABLE billing_payment ADD COLUMN discount_kobo integer NOT NULL DEFAULT 0;

-- A coupon can cover a whole payment, so a recorded payment may be zero.
ALTER TABLE billing_payment DROP CONSTRAINT IF EXISTS billing_payment_amount_kobo_check;
ALTER TABLE billing_payment ADD CONSTRAINT billing_payment_amount_kobo_check CHECK (amount_kobo >= 0);
