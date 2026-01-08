const path = require('path');
const fs = require('fs');
const { connectToDatabase } = require('./connect');
const Post = require('../models/Post');
const Category = require('../models/Category');
const User = require('../models/User');

async function run() {
  await connectToDatabase();

  const users = await User.find();
  const categories = await Category.find();
  if (!users.length || !categories.length) {
    throw new Error('Seed users and categories first');
  }

  // Use an existing image or placeholder
  const uploadsDir = path.join(__dirname, '../public/uploads');
  let imageName = fs.readdirSync(uploadsDir)[0];
  if (!imageName) {
    imageName = 'placeholder.png';
  }

  const samples = [
    { title: 'Lost iPhone 12', description: 'Black iPhone lost near park', type: 'lost' },
    { title: 'Found Wallet', description: 'Brown leather wallet found at mall', type: 'found' },
    { title: 'Lost Passport', description: 'Blue passport lost in subway', type: 'lost' },
    { title: 'Found Keys', description: 'Car keys found in parking lot', type: 'found' }
  ];

  for (const user of users) {
    for (const s of samples) {
      const uniqueTitle = `${s.title} - ${user.username}`;
      const exists = await Post.findOne({ title: uniqueTitle });
      if (exists) continue;
      const category = categories[Math.floor(Math.random() * categories.length)];
      await Post.create({
        userID: String(user._id),
        title: uniqueTitle,
        description: s.description,
        country: 'USA',
        city: 'New York',
        image: imageName,
        status: 'open',
        type: s.type,
        categoryID: category._id
      });
    }
  }
  console.log('Posts seeding completed');
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});


