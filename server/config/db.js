const dns = require('dns');
const mongoose = require('mongoose');

// Fix Windows/ISP DNS refusing SRV lookups for mongodb+srv:// URIs
dns.setServers(['8.8.8.8', '1.1.1.1']);

const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri || uri.includes('<username>')) {
    console.warn(
      '[DB] MONGO_URI is not configured in server/.env. Copy server/.env.example to server/.env and add your MongoDB URI.'
    );
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`[DB] MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[DB] Connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;