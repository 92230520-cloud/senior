const bcrypt = require('bcryptjs');
const { connectToDatabase } = require('./connect');
const User = require('../models/User');

async function run() {
  await connectToDatabase();
  const users = [
    { username: 'Admin', email: 'admin@example.com', password: 'admin123', role: '0' },
    { username: 'Moderator', email: 'mod@example.com', password: 'mod12345', role: '0' },
    { username: 'User One', email: 'user1@example.com', password: 'user12345', role: '1' },
    { username: 'User Two', email: 'user2@example.com', password: 'user12345', role: '1' },
    { username: 'User Three', email: 'user3@example.com', password: 'user12345', role: '1' },
    { username: 'User Four', email: 'user4@example.com', password: 'user12345', role: '1' }
  ];

  for (const u of users) {
    const existing = await User.findOne({ email: u.email });
    if (existing) continue;
    const salt = await bcrypt.genSalt(10);
    const hashPassword = await bcrypt.hash(u.password, salt);
    await User.create({ username: u.username, email: u.email, password: hashPassword, role: u.role });
  }
  console.log('Users seeding completed');
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});


