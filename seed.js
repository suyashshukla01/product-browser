const { connect } = require('./db');
require('dotenv').config();

const categories = ['Electronics', 'Clothing', 'Books', 'Home', 'Sports', 'Beauty', 'Toys', 'Automotive'];

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function randomDate(daysBack) {
  const now = Date.now();
  const past = now - daysBack * 24 * 60 * 60 * 1000;
  return new Date(randomBetween(past, now));
}

async function seed() {
  const db = await connect();
  const collection = db.collection('products');

  console.log('Dropping existing products...');
  await collection.drop().catch(() => {});

  console.log('Building 200,000 products in memory...');

  const products = [];
  for (let i = 1; i <= 2000000; i++) {
    const createdAt = randomDate(730); 
    products.push({
      name: `Product #${i}`,
      category: categories[Math.floor(Math.random() * categories.length)],
      price: parseFloat(randomBetween(10, 1000).toFixed(2)),
      created_at: createdAt,
      updated_at: randomDate(30),
    });
  }

  console.log('Inserting into MongoDB...');


  const BATCH = 10000;
  for (let i = 0; i < products.length; i += BATCH) {
    const batch = products.slice(i, i + BATCH);
    await collection.insertMany(batch, { ordered: false });
    console.log(`  Inserted ${Math.min(i + BATCH, products.length)} / 2000000`);
  }

  console.log('Creating indexes...');

  await collection.createIndex({ created_at: -1, _id: -1 });

  await collection.createIndex({ category: 1, created_at: -1, _id: -1 });

  const count = await collection.countDocuments();
  console.log(`Done! Total products: ${count}`);
  process.exit(0);
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
