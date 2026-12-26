CREATE TABLE IF NOT EXISTS users (
  id serial PRIMARY KEY,
  email varchar(254) UNIQUE NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','admin'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS orders (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  mode text NOT NULL CHECK (mode IN ('Pickup','Delivery')),
  name varchar(80) NOT NULL,
  phone varchar(20) NOT NULL,
  address text NOT NULL,
  apartment text NOT NULL,
  notes text NOT NULL,
  items jsonb NOT NULL CHECK (jsonb_array_length(items) BETWEEN 1 AND 50),
  subtotal_cents integer NOT NULL CHECK (subtotal_cents > 0),
  fee_cents integer NOT NULL CHECK (fee_cents IN (0,300)),
  stage smallint NOT NULL DEFAULT 0 CHECK (stage BETWEEN 0 AND 3)
);
CREATE INDEX IF NOT EXISTS orders_by_customer ON orders(user_id,id DESC);
