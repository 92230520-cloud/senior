const express = require('express');
const router = express.Router();
const Favorite = require('../models/Favorite');
const verify = require('./verifyToken');

// Get all favorites for the logged-in user
router.get('/', verify, async (req, res) => {
    try {
        const favorites = await Favorite.find({ userId: req.user._id })
            .populate('postId')
            .sort({ date: -1 });
        res.json(favorites);
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});

// Check if a specific post is favorited
router.get('/check/:postId', verify, async (req, res) => {
    try {
        const favorite = await Favorite.findOne({
            userId: req.user._id,
            postId: req.params.postId
        });
        res.json({ isFavorite: !!favorite });
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});

// Add a post to favorites
router.post('/add', verify, async (req, res) => {
    try {
        const { postId } = req.body;

        // Check if already exists
        const exists = await Favorite.findOne({
            userId: req.user._id,
            postId: postId
        });

        if (exists) {
            return res.status(400).json({ message: 'Post already in favorites' });
        }

        const favorite = new Favorite({
            userId: req.user._id,
            postId: postId
        });

        const savedFavorite = await favorite.save();
        res.json(savedFavorite);
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});

// Remove a post from favorites
router.delete('/remove/:postId', verify, async (req, res) => {
    try {
        const deletedFavorite = await Favorite.findOneAndDelete({
            userId: req.user._id,
            postId: req.params.postId
        });

        if (!deletedFavorite) {
            return res.status(404).json({ message: 'Favorite not found' });
        }

        res.json(deletedFavorite);
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});

module.exports = router;
