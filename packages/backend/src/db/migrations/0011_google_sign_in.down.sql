-- Google-only accounts have no password. Give them an unusable placeholder
-- (not a valid Argon2 hash, so password login always fails) before restoring NOT NULL.
UPDATE users SET password_hash = '!' WHERE password_hash IS NULL;

ALTER TABLE users
  ALTER COLUMN password_hash SET NOT NULL;

ALTER TABLE users
  DROP COLUMN IF EXISTS google_sub;
