const express = require('express');
const router = express.Router();
const Feedback = require('../models/Feedback');
const User = require('../models/User');
const verify = require('./verifyToken');
const verifyAdmin = require('./verifyAdmin');

// Create new feedback (authenticated users)
router.post('/', verify, async (req, res) => {
    try {
        const required = ['userID', 'username', 'email', 'rating', 'message'];
        for (const field of required) {
            if (!req.body[field]) {
                return res.status(400).json({ message: `Missing field: ${field}` });
            }
        }

        // Validate rating
        const rating = parseInt(req.body.rating);
        if (isNaN(rating) || rating < 1 || rating > 5) {
            return res.status(400).json({ message: 'Rating must be between 1 and 5' });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(req.body.email)) {
            return res.status(400).json({ message: 'Invalid email format' });
        }

        // Validate message length
        if (!req.body.message || req.body.message.trim().length < 10) {
            return res.status(400).json({ message: 'Message must be at least 10 characters long' });
        }

        if (req.body.message.trim().length > 2000) {
            return res.status(400).json({ message: 'Message is too long (maximum 2000 characters)' });
        }

        // Verify userID matches the token (convert both to strings for comparison)
        const tokenUserId = String(req.user._id || req.user.id || req.user);
        const requestUserId = String(req.body.userID);
        if (tokenUserId !== requestUserId) {
            return res.status(403).json({ message: 'Unauthorized: User ID mismatch' });
        }

        // Verify user exists in database (handles cases where user was deleted but has valid token)
        const userExists = await User.findById(requestUserId);
        if (!userExists) {
            return res.status(401).json({ message: 'User not found. Please logout and login again.' });
        }

        // Check if user already submitted feedback (prevent spam)
        const existingFeedback = await Feedback.findOne({ userID: requestUserId });
        if (existingFeedback) {
            return res.status(400).json({ message: 'You have already submitted feedback. Thank you for your input!' });
        }

        const feedback = new Feedback({
            userID: req.body.userID,
            username: req.body.username,
            email: req.body.email,
            rating: rating,
            message: req.body.message
        });

        const savedFeedback = await feedback.save();
        return res.json(savedFeedback);
    } catch (err) {
        return res.status(500).json({ message: err.message || String(err) });
    }
});

// Get all feedbacks (admin only)
router.get('/', verifyAdmin, async (req, res) => {
    try {
        const feedbacks = await Feedback.find().sort({ date: -1 });
        res.json(feedbacks || []);
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});

// Check if user has already submitted feedback
router.get('/check/:userId', verify, async (req, res) => {
    try {
        // Verify userID matches the token
        const tokenUserId = String(req.user._id || req.user.id || req.user);
        const requestUserId = String(req.params.userId);
        if (tokenUserId !== requestUserId) {
            return res.status(403).json({ message: 'Unauthorized: User ID mismatch' });
        }

        const existingFeedback = await Feedback.findOne({ userID: requestUserId });
        res.json({ hasFeedback: !!existingFeedback, feedback: existingFeedback || null });
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});

// Get feedback by user ID (authenticated users - can only see their own)
router.get('/user/:userId', verify, async (req, res) => {
    try {
        // Verify user can only see their own feedbacks (convert both to strings for comparison)
        const tokenUserId = String(req.user._id || req.user.id || req.user);
        const requestUserId = String(req.params.userId);
        if (tokenUserId !== requestUserId) {
            return res.status(403).json({ message: 'Unauthorized: Cannot access other users feedbacks' });
        }

        // Verify user exists
        const userExists = await User.findById(requestUserId);
        if (!userExists) {
            return res.status(401).json({ message: 'User not found. Please logout and login again.' });
        }

        const feedbacks = await Feedback.find({ userID: req.params.userId }).sort({ date: -1 });
        res.json(feedbacks || []);
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});

// Delete feedback (admin only)
router.delete('/:id', verifyAdmin, async (req, res) => {
    try {
        const deletedFeedback = await Feedback.findByIdAndDelete(req.params.id);
        if (!deletedFeedback) {
            return res.status(404).json({ message: 'Feedback not found' });
        }
        res.json({ message: 'Feedback deleted successfully', feedback: deletedFeedback });
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});

module.exports = router;

