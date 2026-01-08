const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
require('dotenv').config();
const { connectToDatabase } = require('./connect');

// Import all models
const User = require('../models/User');
const Category = require('../models/Category');
const Post = require('../models/Post');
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

async function clearAllCollections() {
    console.log('Clearing all collections...');
    
    // Get all collection names
    const collections = await mongoose.connection.db.listCollections().toArray();
    
    for (const collection of collections) {
        const collectionName = collection.name;
        const result = await mongoose.connection.db.collection(collectionName).deleteMany({});
        console.log(`Cleared ${result.deletedCount} documents from ${collectionName}`);
    }
    
    console.log('All collections cleared!\n');
}

async function seedCategories() {
    console.log('Seeding categories...');
    
    const categories = [
        { name: 'Phones', icon: 'fa-mobile-alt' },
        { name: 'Wallets', icon: 'fa-wallet' },
        { name: 'Electronics', icon: 'fa-laptop' },
        { name: 'Documents', icon: 'fa-file-alt' },
        { name: 'Pets', icon: 'fa-paw' },
        { name: 'Keys', icon: 'fa-key' },
        { name: 'Bags', icon: 'fa-shopping-bag' },
        { name: 'Jewelry', icon: 'fa-gem' },
        { name: 'Clothing', icon: 'fa-tshirt' },
        { name: 'Books', icon: 'fa-book' },
        { name: 'Toys', icon: 'fa-gamepad' },
        { name: 'Vehicles', icon: 'fa-car' },
        { name: 'Other', icon: 'fa-question-circle' }
    ];

    for (const cat of categories) {
        const existing = await Category.findOne({ name: cat.name });
        if (!existing) {
            await Category.create(cat);
            console.log(`  ✓ Created category: ${cat.name}`);
        } else {
            console.log(`  - Category already exists: ${cat.name}`);
        }
    }
    
    console.log('Categories seeding completed!\n');
}

async function seedUsers() {
    console.log('Seeding users...');
    
    const password = '123';
    const salt = await bcrypt.genSalt(10);
    const hashPassword = await bcrypt.hash(password, salt);
    
    const users = [
        { username: 'admin', email: 'admin@example.com', password: hashPassword, role: '0' },
        { username: 'hadi1', email: 'hadi1@example.com', password: hashPassword, role: '1' },
        { username: 'hadi2', email: 'hadi2@example.com', password: hashPassword, role: '1' },
        { username: 'hadi3', email: 'hadi3@example.com', password: hashPassword, role: '1' }
    ];

    for (const u of users) {
        const existing = await User.findOne({ email: u.email });
        if (!existing) {
            await User.create(u);
            console.log(`  ✓ Created user: ${u.username} (${u.role === '0' ? 'Admin' : 'User'})`);
        } else {
            // Update existing user
            await User.findOneAndUpdate({ email: u.email }, { 
                username: u.username, 
                password: hashPassword, 
                role: u.role 
            });
            console.log(`  ↻ Updated user: ${u.username} (${u.role === '0' ? 'Admin' : 'User'})`);
        }
    }
    
    console.log('Users seeding completed!\n');
    console.log('Login credentials:');
    console.log('  Admin: admin / 123');
    console.log('  Users: hadi1, hadi2, hadi3 / 123\n');
}

async function run() {
    try {
        await connectToDatabase();
        console.log('Connected to database\n');
        
        // Clear all collections
        await clearAllCollections();
        
        // Seed categories
        await seedCategories();
        
        // Seed users
        await seedUsers();
        
        console.log('✅ Database seeding completed successfully!');
        process.exit(0);
    } catch (err) {
        console.error('❌ Error seeding database:', err);
        process.exit(1);
    }
}

run();

