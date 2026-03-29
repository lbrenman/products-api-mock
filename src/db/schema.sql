CREATE TABLE IF NOT EXISTS products (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(255)      NOT NULL,
  sku         VARCHAR(100)      NOT NULL UNIQUE,
  price       NUMERIC(10, 2)    NOT NULL CHECK (price >= 0),
  category    VARCHAR(100)      NOT NULL,
  description TEXT,
  stock       INTEGER           NOT NULL DEFAULT 0 CHECK (stock >= 0),
  image_url   TEXT,
  created_at  TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ       NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_sku      ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
