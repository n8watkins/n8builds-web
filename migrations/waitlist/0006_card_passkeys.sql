-- The passkeys that unlock the owner's card app (/card/show, lib/card-passkeys.ts,
-- docs/DATABASE.md). Only his: registering one needs the CARD_ENROLL_CODE secret.
-- A public key and a counter per passkey; no secret and nothing about anyone else.

CREATE TABLE card_passkeys (
  -- The credential's id, base64url, as the browser reports it.
  id TEXT PRIMARY KEY,
  -- The COSE public key, base64url.
  public_key TEXT NOT NULL,
  -- The authenticator's signature counter (0 for most passkeys), kept to spot a cloned key.
  counter INTEGER NOT NULL DEFAULT 0,
  -- JSON array of transports ("internal", "hybrid", ...), a hint for the next unlock.
  transports TEXT,
  created_at TEXT NOT NULL,
  last_used_at TEXT
);
