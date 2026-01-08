const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const verify = require('./verifyToken');

// helper: get logged user id from token middleware
const getAuthUserId = (req) => {
  // your verifyToken usually sets req.user.id OR req.user._id
  return String(req.user?.id || req.user?._id || '');
};

// ✅ Get notifications for a specific user
router.get('/user/:userId', verify, async (req, res) => {
  try {
    const authId = getAuthUserId(req);
    const userId = String(req.params.userId || '');

    // ✅ security: user can only access his notifications
    if (!authId || authId !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const notifications = await Notification.find({ recipientID: userId })
      .sort({ date: -1 })
      .limit(50);

    res.json(notifications || []);
  } catch (err) {
    res.status(500).json({ message: err.message || String(err) });
  }
});

// ✅ Get unread notifications count for a specific user
router.get('/user/:userId/unread-count', verify, async (req, res) => {
  try {
    const authId = getAuthUserId(req);
    const userId = String(req.params.userId || '');

    if (!authId || authId !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const count = await Notification.countDocuments({
      recipientID: userId,
      read: false
    });

    res.json({ count });
  } catch (err) {
    res.status(500).json({ message: err.message || String(err) });
  }
});

// ✅ Mark notification as read (only owner)
router.patch('/:id/read', verify, async (req, res) => {
  try {
    const authId = getAuthUserId(req);

    const notif = await Notification.findById(req.params.id);
    if (!notif) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    // ✅ security: only owner can mark read
    if (String(notif.recipientID) !== authId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    notif.read = true;
    const updated = await notif.save();

    // ✅ realtime update to this user (optional but best)
    const io = req.app.get('io');
    const onlineUsers = req.app.get('onlineUsers'); // Map(userId -> socketId)
    if (io && onlineUsers) {
      const socketId = onlineUsers.get(String(updated.recipientID));
      if (socketId) {
        io.to(socketId).emit('notification:read', { notificationId: String(updated._id) });
      }
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message || String(err) });
  }
});

// ✅ Mark all notifications as read for a user (only owner)
router.patch('/user/:userId/read-all', verify, async (req, res) => {
  try {
    const authId = getAuthUserId(req);
    const userId = String(req.params.userId || '');

    if (!authId || authId !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const result = await Notification.updateMany(
      { recipientID: userId, read: false },
      { $set: { read: true } }
    );

    res.json({
      message: 'All notifications marked as read',
      modifiedCount: result.modifiedCount
    });
  } catch (err) {
    res.status(500).json({ message: err.message || String(err) });
  }
});

// ✅ Delete notification (only owner)
router.delete('/:id', verify, async (req, res) => {
  try {
    const authId = getAuthUserId(req);

    const notif = await Notification.findById(req.params.id);
    if (!notif) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    if (String(notif.recipientID) !== authId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await Notification.findByIdAndDelete(req.params.id);
    res.json({ message: 'Notification deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message || String(err) });
  }
});

module.exports = router;
