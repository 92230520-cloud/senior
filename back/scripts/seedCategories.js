const { connectToDatabase } = require('./connect');
const Category = require('../models/Category');

async function run() {
  await connectToDatabase();
  const defaults = [
    { name: 'Phones', icon: 'fa-mobile-alt' },
    { name: 'Wallets', icon: 'fa-wallet' },
    { name: 'Electronics', icon: 'fa-laptop' },
    { name: 'Documents', icon: 'fa-file-alt' },
    { name: 'Pets', icon: 'fa-paw' },
    { name: 'Keys', icon: 'fa-key' },
    { name: 'Bags', icon: 'fa-shopping-bag' },
    { name: 'Jewelry', icon: 'fa-gem' }
  ];

  for (const c of defaults) {
    const exists = await Category.findOne({ name: c.name });
    if (!exists) {
      await Category.create(c);
    }
  }
  console.log('Categories seeding completed');
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});


