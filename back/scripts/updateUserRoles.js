const { connectToDatabase } = require('./connect');
const User = require('../models/User');

async function run() {
  await connectToDatabase();
  
  // Update all users with role 'admin' to '0'
  const adminUpdate = await User.updateMany(
    { role: 'admin' },
    { $set: { role: '0' } }
  );
  console.log(`Updated ${adminUpdate.modifiedCount} admin users to role "0"`);
  
  // Update all users with role 'moderator' to '0' (treating moderators as admins)
  const modUpdate = await User.updateMany(
    { role: 'moderator' },
    { $set: { role: '0' } }
  );
  console.log(`Updated ${modUpdate.modifiedCount} moderator users to role "0"`);
  
  // Update all users with role 'user' to '1'
  const userUpdate = await User.updateMany(
    { role: 'user' },
    { $set: { role: '1' } }
  );
  console.log(`Updated ${userUpdate.modifiedCount} regular users to role "1"`);
  
  // Update all users with role '2' to '1' (if any)
  const role2Update = await User.updateMany(
    { role: '2' },
    { $set: { role: '1' } }
  );
  console.log(`Updated ${role2Update.modifiedCount} users from role "2" to "1"`);
  
  console.log('\nAll user roles updated successfully!');
  console.log('Role "0" = Admin');
  console.log('Role "1" = User');
  
  // Display all users with their new roles
  const allUsers = await User.find({}, 'username email role');
  console.log('\nCurrent users in database:');
  allUsers.forEach(user => {
    console.log(`  - ${user.username} (${user.email}): role "${user.role}" ${user.role === '0' ? '[ADMIN]' : '[USER]'}`);
  });
  
  process.exit(0);
}

run().catch((err) => {
  console.error('Error updating user roles:', err);
  process.exit(1);
});

