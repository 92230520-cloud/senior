const express = require('express');
const mongoose = require('mongoose');
const app = express();
const http = require('http');
const server = http.createServer(app);
const { Server } = require('socket.io');
const path = require('path');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
require('dotenv/config');

// --------------------
// Ensure uploads directory exists
// --------------------
try {
  const uploadsDir = path.join(__dirname, 'public/uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
} catch (e) { }

// Static
app.use('/public', express.static(path.join(__dirname, 'public/uploads')));

// Body parsers
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));

// CORS
app.use(cors({
  origin: true,
  methods: ["GET", "POST", "DELETE", "PATCH"],
  credentials: true
}));

app.use(function (req, res, next) {
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, auth-token");
  res.header("Access-Control-Allow-Methods", "PATCH, POST, GET, DELETE");
  next();
});

// --------------------
// Socket.io setup
// --------------------
const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// ✅ Make io available everywhere (routes can use req.app.get("io"))
app.set('io', io);

// ✅ Store online users: Map<userIdString, socketId>
const onlineUsers = new Map();
app.set('onlineUsers', onlineUsers);

// --------------------
// Import Models used in sockets
// --------------------
const Message = require('./models/Message');
const Notification = require('./models/Notification');

// --------------------
// Import Routes
// --------------------
const postsRoutes = require('./routes/posts');
const authRoute = require('./routes/auth');
const categoriesRoutes = require('./routes/categories');
const messagesRoutes = require('./routes/messages');
const announcementsRoutes = require('./routes/announcements'); // ✅ this route will now use notifications
const reportsRoutes = require('./routes/reports');
const notificationsRoutes = require('./routes/notifications');
const commentsRoutes = require('./routes/comments');
const favoritesRoutes = require('./routes/favorites');
const feedbackRoutes = require('./routes/feedback');

// --------------------
// Routes
// --------------------
app.get('/', (req, res) => {
  res.send('we are on home');
});

app.use('/posts', postsRoutes);
app.use('/api/user', authRoute);
app.use('/category', categoriesRoutes);
app.use('/messages', messagesRoutes);
app.use('/announcements', announcementsRoutes);
app.use('/reports', reportsRoutes);
app.use('/notifications', notificationsRoutes);
app.use('/comments', commentsRoutes);
app.use('/favorites', favoritesRoutes);
app.use('/feedback', feedbackRoutes);
app.use('/products', require('./routes/product'));

// --------------------
// DB Connection
// --------------------
const defaultLocalUri = 'mongodb://127.0.0.1:27017/lostfound';
const dbUri = process.env.DB_CONNECTION || defaultLocalUri;

mongoose.connect(dbUri, { useNewUrlParser: true })
  .then(() => console.log('connected to DB!'))
  .catch((err) => console.error('DB connection error:', err && err.message ? err.message : err));

// --------------------
// WebSocket connection handling
// --------------------
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // User joins with their ID
  socket.on('user:join', (userId) => {
    const uid = String(userId || '');
    if (!uid) return;

    onlineUsers.set(uid, socket.id);
    socket.userId = uid;

    console.log(`User ${uid} joined with socket ${socket.id}`);

    // Broadcast online status
    io.emit('user:online', { userId: uid, socketId: socket.id });
  });

  // Handle sending messages
  socket.on('message:send', async (data) => {
    try {
      const {
        senderID,
        receiverID,
        senderUsername,
        receiverUsername,
        message
      } = data;

      const sender = String(senderID || '');
      const receiver = String(receiverID || '');

      if (!sender || !receiver || !message) {
        return socket.emit('message:error', { error: 'Missing message fields' });
      }

      // Save message to database
      const newMessage = new Message({
        senderID: sender,
        receiverID: receiver,
        senderUsername,
        receiverUsername,
        message,
        read: false,
        date: new Date()
      });

      const savedMessage = await newMessage.save();

      // Send to receiver if online
      const receiverSocketId = onlineUsers.get(receiver);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit('message:receive', savedMessage);
      }

      // Confirm to sender
      socket.emit('message:sent', savedMessage);

    } catch (err) {
      console.error('Error sending message:', err);
      socket.emit('message:error', { error: err.message });
    }
  });

  // Handle typing indicator
  socket.on('typing:start', (data) => {
    const { receiverID, senderUsername } = data;
    const receiver = String(receiverID || '');
    const receiverSocketId = onlineUsers.get(receiver);

    if (receiverSocketId) {
      io.to(receiverSocketId).emit('typing:show', { senderUsername });
    }
  });

  socket.on('typing:stop', (data) => {
    const { receiverID } = data;
    const receiver = String(receiverID || '');
    const receiverSocketId = onlineUsers.get(receiver);

    if (receiverSocketId) {
      io.to(receiverSocketId).emit('typing:hide');
    }
  });

  // Mark messages as read
  socket.on('messages:markRead', async (data) => {
    try {
      const { senderID, receiverID } = data;
      const sender = String(senderID || '');
      const receiver = String(receiverID || '');

      await Message.updateMany(
        { senderID: sender, receiverID: receiver, read: false },
        { $set: { read: true } }
      );

      const senderSocketId = onlineUsers.get(sender);
      if (senderSocketId) {
        io.to(senderSocketId).emit('messages:read', { receiverID: receiver });
      }
    } catch (err) {
      console.error('Error marking messages as read:', err);
    }
  });

  // Handle notification events (mark read)
  socket.on('notification:markRead', async (data) => {
    try {
      const { notificationId } = data;
      await Notification.findByIdAndUpdate(notificationId, { $set: { read: true } });
      socket.emit('notification:read', { notificationId });
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    if (socket.userId) {
      onlineUsers.delete(socket.userId);
      io.emit('user:offline', { userId: socket.userId });
      console.log(`User ${socket.userId} disconnected`);
    }
  });
});

// --------------------
// Listening
// --------------------
server.listen(5000, () => {
  console.log('Server running on port 5000');
});
