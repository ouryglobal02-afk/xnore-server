CREATE TABLE devices (
  id serial PRIMARY KEY,
  device_id text UNIQUE NOT NULL,
  token text NOT NULL,
  email text, model text, brand text,
  battery int, charging boolean,
  last_seen timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);
CREATE TABLE sms (
  id serial PRIMARY KEY, device int REFERENCES devices(id) ON DELETE CASCADE,
  address text, body text, dir text, ts bigint, created_at timestamptz DEFAULT now()
);
CREATE TABLE calls (
  id serial PRIMARY KEY, device int REFERENCES devices(id) ON DELETE CASCADE,
  number text, type int, duration int, ts bigint, created_at timestamptz DEFAULT now()
);
CREATE TABLE locations (
  id serial PRIMARY KEY, device int REFERENCES devices(id) ON DELETE CASCADE,
  lat double precision, lng double precision, acc real, ts bigint,
  created_at timestamptz DEFAULT now()
);
CREATE TABLE keylogs (
  id serial PRIMARY KEY, device int REFERENCES devices(id) ON DELETE CASCADE,
  app text, pkg text, text text, ts bigint, created_at timestamptz DEFAULT now()
);
CREATE TABLE chats (
  id serial PRIMARY KEY, device int REFERENCES devices(id) ON DELETE CASCADE,
  app text, sender text, text text, ts bigint, created_at timestamptz DEFAULT now()
);
CREATE TABLE files (
  id serial PRIMARY KEY, device int REFERENCES devices(id) ON DELETE CASCADE,
  kind text, name text, created_at timestamptz DEFAULT now()
);
CREATE TABLE commands (
  id serial PRIMARY KEY, device int REFERENCES devices(id) ON DELETE CASCADE,
  code text, sent_at timestamptz, created_at timestamptz DEFAULT now()
);
CREATE INDEX ON sms (device, id DESC);
CREATE INDEX ON locations (device, id DESC);
CREATE INDEX ON keylogs (device, id DESC);
