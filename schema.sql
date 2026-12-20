CREATE TABLE IF NOT EXISTS devices (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  device_id text UNIQUE NOT NULL,
  token text NOT NULL,
  email text, model text, brand text,
  battery int, charging boolean,
  last_seen timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sms (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  device int REFERENCES devices(id) ON DELETE CASCADE,
  address text, body text, dir text, ts bigint,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS calls (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  device int REFERENCES devices(id) ON DELETE CASCADE,
  number text, type int, duration int, ts bigint,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS locations (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  device int REFERENCES devices(id) ON DELETE CASCADE,
  lat double precision, lng double precision, acc real, ts bigint,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS keylogs (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  device int REFERENCES devices(id) ON DELETE CASCADE,
  app text, pkg text, text text, ts bigint,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chats (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  device int REFERENCES devices(id) ON DELETE CASCADE,
  app text, sender text, text text, ts bigint,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS files (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  device int REFERENCES devices(id) ON DELETE CASCADE,
  kind text, name text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS commands (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  device int REFERENCES devices(id) ON DELETE CASCADE,
  code text, sent_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sms_dev ON sms (device, id DESC);
CREATE INDEX IF NOT EXISTS loc_dev ON locations (device, id DESC);
CREATE INDEX IF NOT EXISTS key_dev ON keylogs (device, id DESC);

ALTER TABLE commands ADD COLUMN IF NOT EXISTS arg text;
CREATE TABLE IF NOT EXISTS screens (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  device int REFERENCES devices(id) ON DELETE CASCADE,
  data bytea, ts timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS lsres (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  device int REFERENCES devices(id) ON DELETE CASCADE,
  path text, body text, ts timestamptz DEFAULT now()
);
