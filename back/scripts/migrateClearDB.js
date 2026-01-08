const mongoose = require('mongoose');
require('dotenv').config();
const { connectToDatabase } = require('./connect');

// Import all models
const User = require('../models/User');
const Post = require('../models/Post');
const Category = require('../models/Category');
const Comment = require('../models/Comment');
const Message = require('../models/Message');
const Location = require('../models/Location');
const Favorite = require('../models/Favorite');
const Feedback = require('../models/Feedback');
const Report = require('../models/Report');
const Announcement = require('../models/Announcement');
const Notification = require('../models/Notification');
const BannedUser = require('../models/BannedUser');
const AISuggestion = require('../models/AISuggestion');

async function clearDatabase() {
    try {
        await connectToDatabase();
        console.log('Connected to database');

        // Get all collection names
        const collections = await mongoose.connection.db.listCollections().toArray();
        
        console.log('Clearing all collections...');
        
        // Delete all documents from each collection
        for (const collection of collections) {
            const collectionName = collection.name;
            const result = await mongoose.connection.db.collection(collectionName).deleteMany({});
            console.log(`Cleared ${result.deletedCount} documents from ${collectionName}`);
        }

        console.log('Database cleared successfully!');
        process.exit(0);
    } catch (err) {
        console.error('Error clearing database:', err);
        process.exit(1);
    }
}

clearDatabase();

