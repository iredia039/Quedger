-- Store only the Paystack subaccount reference. Full account numbers are sent
-- to Paystack during onboarding and are not retained in Quedger's database.
ALTER TABLE stores
  ADD COLUMN paystack_subaccount_code TEXT UNIQUE;

-- Snapshot the payout destination used when the transaction is initialized so
-- later store changes cannot alter the association for an existing payment.
ALTER TABLE transactions
  ADD COLUMN paystack_subaccount_code TEXT;
