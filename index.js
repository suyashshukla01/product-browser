const express = require('express');
const cors = require('cors');
const path = require('path');
const { ObjectId } = require('mongodb');
const { connect } = require('./db');
require('dotenv').config();


const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));


function encodeCursor(created_at, _id) {
  const payload = JSON.stringify({ created_at, _id: _id.toString() });
  return Buffer.from(payload).toString('base64');
}


function decodeCursor(cursorStr) {
  try {
    const payload = Buffer.from(cursorStr, 'base64').toString('utf8');
    const parsed = JSON.parse(payload);
    return {
      created_at: new Date(parsed.created_at),
      _id: new ObjectId(parsed._id),
    };
  } catch {
    return null;
  }
}

// ─── ROUTES ─────────────────────────────────────────────────────────────────

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/categories', async (req, res) => {
  try {
    const db = await connect();
    const categories = await db.collection('products').distinct('category');
    res.json({ categories: categories.sort() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const db = await connect();
    const collection = db.collection('products');

    const { cursor, category } = req.query;
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);


    const fetchLimit = limit + 1;

    const filter = {};

    if (category) {
      filter.category = category;
    }

    if (cursor) {
      const decoded = decodeCursor(cursor);
      if (!decoded) return res.status(400).json({ error: 'Invalid cursor' });

      const { created_at: lastCreatedAt, _id: lastId } = decoded;

      
      filter.$or = [
        { created_at: { $lt: lastCreatedAt } },
        { created_at: lastCreatedAt, _id: { $lt: lastId } },
      ];
    }

    const products = await collection
      .find(filter)
      .sort({ created_at: -1, _id: -1 })
      .limit(fetchLimit)
      .toArray();

    const hasMore = products.length > limit;
    const page = hasMore ? products.slice(0, limit) : products;

    let nextCursor = null;
    if (hasMore && page.length > 0) {
      const last = page[page.length - 1];
      nextCursor = encodeCursor(last.created_at, last._id);
    }

    res.json({
      data: page,
      nextCursor,
      hasMore,
      count: page.length,
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
