const mongoose = require('mongoose');
const Post = require('../models/Post');
require('dotenv').config();

// Database connection string - same as app.js
const defaultLocalUri = 'mongodb://127.0.0.1:27017/lostfound';
const MONGODB_URI = process.env.DB_CONNECTION || defaultLocalUri;

async function migratePostStatus() {
    try {
        // Connect to MongoDB
        await mongoose.connect(MONGODB_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        
        console.log('Connected to MongoDB');
        
        // Find all posts that don't have a proper status
        const postsToUpdate = await Post.find({
            $or: [
                { status: { $exists: false } },
                { status: null },
                { status: '' },
                { status: 'status' } // The old default value
            ]
        });
        
        console.log(`Found ${postsToUpdate.length} posts to update`);
        
        if (postsToUpdate.length === 0) {
            console.log('No posts need updating. All posts have valid status values.');
            await mongoose.connection.close();
            return;
        }
        
        // Ask user for preference
        console.log('\nHow would you like to set the status for existing posts?');
        console.log('1. Set all to "approved" (recommended - keeps all posts visible)');
        console.log('2. Set all to "pending" (requires admin review for all)');
        console.log('3. Set all to "rejected" (hides all posts)');
        
        // For this script, we'll default to 'approved' to keep existing posts visible
        // You can modify this based on your needs
        const defaultStatus = 'approved';
        
        console.log(`\nSetting all posts to: ${defaultStatus}`);
        
        // Update all posts in bulk
        const result = await Post.updateMany(
            {
                $or: [
                    { status: { $exists: false } },
                    { status: null },
                    { status: '' },
                    { status: 'status' }
                ]
            },
            {
                $set: { status: defaultStatus }
            }
        );
        
        console.log(`\nMigration complete!`);
        console.log(`Updated ${result.modifiedCount} posts to status: ${defaultStatus}`);
        
        // Verify the update
        const verifyCount = await Post.countDocuments({ status: defaultStatus });
        console.log(`\nVerification: ${verifyCount} posts now have status: ${defaultStatus}`);
        
        // Show breakdown of all statuses
        const statuses = await Post.aggregate([
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]);
        
        console.log('\nCurrent status breakdown:');
        statuses.forEach(status => {
            console.log(`  ${status._id}: ${status.count} posts`);
        });
        
        await mongoose.connection.close();
        console.log('\nDatabase connection closed');
        
    } catch (error) {
        console.error('Error during migration:', error);
        await mongoose.connection.close();
        process.exit(1);
    }
}

// Run the migration
console.log('=== Post Status Migration Script ===\n');
console.log('This script will update all existing posts to have a valid status field.');
console.log('Existing posts without status will be set to "approved" by default.\n');

migratePostStatus();

