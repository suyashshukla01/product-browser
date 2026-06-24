const { MongoClient } = require('mongodb');
require('dotenv').config();

const dns = require('dns');
dns.setServers(['8.8.8.8','8.8.4.4']);

const client = new MongoClient(process.env.MONGODB_URI);
let db;

async function connect() {
  if (db) return db;
  await client.connect();
  db = client.db('productbrowser');
  console.log('Connected to MongoDB');
  return db;
}

module.exports = { connect };
