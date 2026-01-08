const { connectToDatabase } = require('./connect');
const Announcement = require('../models/Announcement');
const User = require('../models/User');

async function run() {
  await connectToDatabase();
  
  // Find an admin user (role "0" is admin)
  const admin = await User.findOne({ role: '0' });
  
  if (!admin) {
    console.log('No admin user found. Please run seedUsers.js first.');
    process.exit(1);
  }

  const announcements = [
    {
      title: 'Welcome to Lost & Found Platform!',
      content: 'Welcome to our Lost & Found community! We are here to help reunite people with their lost items. Please remember to provide detailed descriptions and accurate locations when posting about lost or found items.',
      adminID: admin._id.toString(),
      adminUsername: admin.username,
      isActive: true
    },
    {
      title: 'Important Security Tips',
      content: 'For your safety, please never share personal information such as your phone number, home address, or financial details in public posts. Always meet in safe, public places when arranging item returns.',
      adminID: admin._id.toString(),
      adminUsername: admin.username,
      isActive: true
    },
    {
      title: 'How to Report Found Items',
      content: 'Found something? Great! When posting about found items, please include: 1) Clear photos from multiple angles, 2) The exact location where the item was found, 3) The date and time you found it, 4) Any distinctive features. This helps legitimate owners identify their belongings.',
      adminID: admin._id.toString(),
      adminUsername: admin.username,
      isActive: true
    }
  ];

  for (const announcement of announcements) {
    const existing = await Announcement.findOne({ title: announcement.title });
    if (existing) {
      console.log(`Announcement "${announcement.title}" already exists, skipping...`);
      continue;
    }
    await Announcement.create(announcement);
    console.log(`Created announcement: "${announcement.title}"`);
  }
  
  console.log('Announcements seeding completed');
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

