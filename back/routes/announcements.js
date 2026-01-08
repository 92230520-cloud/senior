const express = require('express');
const router = express.Router();
const Announcement = require('../models/Announcement');
const verify = require('./verifyToken');
const verifyAdmin = require('./verifyAdmin');

const User = require('../models/User');
const Notification = require('../models/Notification');

// Get all announcements (accessible to all authenticated users)
router.get('/', verify, async (req, res) => {
  try {
    const announcements = await Announcement.find({ isActive: true }).sort({ date: -1 });
    res.json(announcements || []);
  } catch (err) {
    res.status(500).json({ message: err.message || String(err) });
  }
});

// Get all announcements including inactive ones (admin only)
router.get('/all', verifyAdmin, async (req, res) => {
  try {
    const announcements = await Announcement.find().sort({ date: -1 });
    res.json(announcements || []);
  } catch (err) {
    res.status(500).json({ message: err.message || String(err) });
  }
});

// Get single announcement by ID
router.get('/:id', verify, async (req, res) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) return res.status(404).json({ message: 'Announcement not found' });
    res.json(announcement);
  } catch (err) {
    res.status(500).json({ message: err.message || String(err) });
  }
});

// Create new announcement (admin only) + notify users
router.post('/', verifyAdmin, async (req, res) => {
  try {
    const required = ['title', 'content', 'adminID', 'adminUsername'];
    for (const field of required) {
      if (!req.body[field]) {
        return res.status(400).json({ message: `Missing field: ${field}` });
      }
    }

    const announcement = new Announcement({
      title: req.body.title,
      content: req.body.content,
      adminID: req.body.adminID,
      adminUsername: req.body.adminUsername,
      isActive: req.body.isActive !== undefined ? req.body.isActive : true
    });

    const savedAnnouncement = await announcement.save();

    //  Notify all users (except admin) ONLY if announcement is active
    if (savedAnnouncement.isActive) {
      const users = await User.find(
        { _id: { $ne: savedAnnouncement.adminID } },
        { _id: 1, username: 1 }
      );

      const notifDocs = users.map(u => ({
        recipientID: String(u._id),
        recipientUsername: u.username,              //  REQUIRED (FIX)
        type: 'new_announcement',
        title: 'New Announcement',
        message: `${savedAnnouncement.adminUsername}: ${savedAnnouncement.title}`,
        data: {
          announcementID: String(savedAnnouncement._id) //  store inside "data" (fits your schema)
        },
        read: false,
        date: new Date()
      }));

      const created = await Notification.insertMany(notifDocs);

      // Realtime socket emit (optional)
      const io = req.app.get('io');
      const onlineUsers = req.app.get('onlineUsers'); // Map(userId -> socketId)

      if (io && onlineUsers) {
        created.forEach(n => {
          const socketId = onlineUsers.get(String(n.recipientID));
          if (socketId) {
            io.to(socketId).emit('notification:new', n);
          }
        });
      }
    }

    return res.json(savedAnnouncement);
  } catch (err) {
    return res.status(500).json({ message: err.message || String(err) });
  }
});

// Update announcement (admin only)
router.patch('/:id', verifyAdmin, async (req, res) => {
  try {
    const updateFields = {
      title: req.body.title,
      content: req.body.content,
      isActive: req.body.isActive
    };

    const updatedAnnouncement = await Announcement.findByIdAndUpdate(
      req.params.id,
      { $set: updateFields },
      { new: true }
    );

    if (!updatedAnnouncement) return res.status(404).json({ message: 'Announcement not found' });
    return res.json(updatedAnnouncement);
  } catch (err) {
    return res.status(500).json({ message: err.message || String(err) });
  }
});

// Delete announcement (admin only)
router.delete('/:id', verifyAdmin, async (req, res) => {
  try {
    const deletedAnnouncement = await Announcement.findByIdAndDelete(req.params.id);
    if (!deletedAnnouncement) return res.status(404).json({ message: 'Announcement not found' });
    res.json({ message: 'Announcement deleted successfully', announcement: deletedAnnouncement });
  } catch (err) {
    res.status(500).json({ message: err.message || String(err) });
  }
});

module.exports = router;
