#!/usr/bin/env node
/**
 * Seed script for products-api
 *
 * Usage:
 *   node src/data/seed.js           # Insert products from products.json
 *   node src/data/seed.js --clear   # Truncate table first, then insert
 *
 * Requires DATA_MODE=postgres and DATABASE_URL set in .env
 */
require('dotenv').config();

const path = require('path');
const fs = require('fs');
const { Pool } = require('pg');
const products = require('./products.json');

const dataMode = process.env.DATA_MODE || 'mock';

if (dataMode !== 'postgres') {
  console.log('INFO: DATA_MODE is not "postgres" — no database seeding required.');
  console.log('      Mock data is loaded automatically from src/data/products.json at startup.');
  process.exit(0);
}

const clear = process.argv.includes('--clear');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function seed() {
  const client = await pool.connect();
  try {
    console.log('Connecting to PostgreSQL...');

    if (clear) {
      await client.query('TRUNCATE TABLE products RESTART IDENTITY CASCADE');
      console.log('Cleared products table.');
    }

    const schema = fs.readFileSync(path.join(__dirname, '../db/schema.sql'), 'utf8');
    await client.query(schema);
    console.log('Schema applied.');

    let inserted = 0;
    for (const p of products) {
      await client.query(
        `INSERT INTO products (name, sku, price, category, description, stock, image_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (sku) DO NOTHING`,
        [p.name, p.sku, p.price, p.category, p.description || null, p.stock ?? 0, p.imageUrl || null]
      );
      inserted++;
    }

    console.log(`Seeded ${inserted} products successfully.`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
