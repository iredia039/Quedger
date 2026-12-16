-- Google sign-in support.
-- google_sub is Google's stable, unique account ID (the "sub" claim of the ID token).
-- Accounts created through Google have no password, so password_hash becomes nullable.
ALTER TABLE users
  ALTER COLUMN password_hash DROP NOT NULL;

ALTER TABLE users
  ADD COLUMN google_sub TEXT UNIQUE;
