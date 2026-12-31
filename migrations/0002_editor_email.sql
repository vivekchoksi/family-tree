-- Additive only: existing rows keep a NULL email.
ALTER TABLE revisions ADD COLUMN editor_email TEXT;
