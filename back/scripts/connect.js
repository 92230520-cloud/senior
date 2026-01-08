const mongoose = require('mongoose');
require('dotenv').config();

async function connectToDatabase() {
    const connectionString = process.env.DB_CONNECTION;
    if (!connectionString) {
        throw new Error('Missing DB_CONNECTION in .env');
    }
    await mongoose.connect(connectionString, { useNewUrlParser: true });
}

module.exports = { connectToDatabase };


