const { validationResult } = require('express-validator');
const { buildPaginationMeta } = require('../middleware/pagination');

// --- Mock mode setup ---
let mockProducts = [];
if (process.env.DATA_MODE !== 'postgres') {
  try {
    mockProducts = require('../data/products.json');
  } catch (e) {
    console.warn('Could not load src/data/products.json — starting with empty mock data');
  }
}
let mockIdCounter = mockProducts.length
  ? Math.max(...mockProducts.map((p) => p.id)) + 1
  : 1;

function getDb() {
  return require('../db/client');
}

function handleValidationErrors(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ error: 'Validation failed', details: errors.array() });
    return true;
  }
  return false;
}

async function list(req, res) {
  try {
    const { page, limit, offset } = req.pagination;

    if (process.env.DATA_MODE === 'postgres') {
      const db = getDb();
      const countResult = await db.query('SELECT COUNT(*)::int AS total FROM products');
      const total = countResult.rows[0].total;
      const result = await db.query(
        'SELECT * FROM products ORDER BY created_at DESC LIMIT $1 OFFSET $2',
        [limit, offset]
      );
      return res.json({ data: result.rows, pagination: buildPaginationMeta(total, page, limit) });
    }

    const total = mockProducts.length;
    const data = mockProducts.slice(offset, offset + limit);
    return res.json({ data, pagination: buildPaginationMeta(total, page, limit) });
  } catch (err) {
    console.error('list error:', err);
    res.status(500).json({ error: 'Failed to retrieve products' });
  }
}

async function getById(req, res) {
  try {
    const id = parseInt(req.params.id);

    if (process.env.DATA_MODE === 'postgres') {
      const db = getDb();
      const result = await db.query('SELECT * FROM products WHERE id = $1', [id]);
      if (!result.rows.length) return res.status(404).json({ error: 'Product not found' });
      return res.json({ data: result.rows[0] });
    }

    const product = mockProducts.find((p) => p.id === id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    return res.json({ data: product });
  } catch (err) {
    console.error('getById error:', err);
    res.status(500).json({ error: 'Failed to retrieve product' });
  }
}

async function create(req, res) {
  if (handleValidationErrors(req, res)) return;

  try {
    const { name, sku, price, category, description, stock, imageUrl } = req.body;

    if (process.env.DATA_MODE === 'postgres') {
      const db = getDb();
      const result = await db.query(
        `INSERT INTO products (name, sku, price, category, description, stock, image_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [name, sku, price, category, description || null, stock ?? 0, imageUrl || null]
      );
      return res.status(201).json({ data: result.rows[0] });
    }

    const newProduct = {
      id: mockIdCounter++,
      name, sku, price, category,
      description: description || null,
      stock: stock ?? 0,
      imageUrl: imageUrl || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockProducts.push(newProduct);
    return res.status(201).json({ data: newProduct });
  } catch (err) {
    console.error('create error:', err);
    res.status(500).json({ error: 'Failed to create product' });
  }
}

async function update(req, res) {
  if (handleValidationErrors(req, res)) return;

  try {
    const id = parseInt(req.params.id);
    const { name, sku, price, category, description, stock, imageUrl } = req.body;

    if (process.env.DATA_MODE === 'postgres') {
      const db = getDb();
      const result = await db.query(
        `UPDATE products
         SET name=$1, sku=$2, price=$3, category=$4, description=$5, stock=$6, image_url=$7, updated_at=NOW()
         WHERE id=$8 RETURNING *`,
        [name, sku, price, category, description || null, stock ?? 0, imageUrl || null, id]
      );
      if (!result.rows.length) return res.status(404).json({ error: 'Product not found' });
      return res.json({ data: result.rows[0] });
    }

    const idx = mockProducts.findIndex((p) => p.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Product not found' });
    mockProducts[idx] = {
      ...mockProducts[idx],
      name, sku, price, category,
      description: description || null,
      stock: stock ?? 0,
      imageUrl: imageUrl || null,
      updated_at: new Date().toISOString(),
    };
    return res.json({ data: mockProducts[idx] });
  } catch (err) {
    console.error('update error:', err);
    res.status(500).json({ error: 'Failed to update product' });
  }
}

async function remove(req, res) {
  try {
    const id = parseInt(req.params.id);

    if (process.env.DATA_MODE === 'postgres') {
      const db = getDb();
      const result = await db.query('DELETE FROM products WHERE id=$1 RETURNING *', [id]);
      if (!result.rows.length) return res.status(404).json({ error: 'Product not found' });
      return res.json({ data: result.rows[0] });
    }

    const idx = mockProducts.findIndex((p) => p.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Product not found' });
    const [deleted] = mockProducts.splice(idx, 1);
    return res.json({ data: deleted });
  } catch (err) {
    console.error('remove error:', err);
    res.status(500).json({ error: 'Failed to delete product' });
  }
}

module.exports = { list, getById, create, update, remove };
