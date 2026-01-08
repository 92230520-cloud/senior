const express = require('express');
const router = express.Router();
const Comment = require('../models/Comment');
const verify = require('./verifyToken'); // assuming this middleware exists and adds user to req.user

// GET comments for a specific post
router.get('/:postId', async (req, res) => {
    try {
        const comments = await Comment.find({ post_id: req.params.postId })
            .populate('commenter_id', 'username email') // Populate username specifically, maybe add avatar if user has one
            .sort({ date: 1 }); // Oldest first, like Facebook usually? Or newest first? Facebook usually does most relevant or all comments. Let's do chronological for now.

        // Debug POPULATION

        if (comments.length > 0) {
            console.log('First comment commenter_id:', comments[0].commenter_id);
            if (!comments[0].commenter_id) {
                console.log('Population failed for comment:', comments[0]);
            }
        }

        res.json(comments);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST add a new comment
router.post('/', verify, async (req, res) => {
    // req.user should be available from verify middleware
    // req.user._id or req.user.id depending on implementation

    // Check if verify middleware puts user in req.user
    // If we look at other routes, we can confirm. 
    // Assuming req.user is populated.

    const userId = req.user._id || req.user.id || req.user;

    // START FIX: Check if user actually exists in DB
    // This handles cases where user was deleted but has a valid old token
    const userExists = await require('../models/User').findById(userId);
    if (!userExists) {
        return res.status(401).json({ message: "User not found. Please logout and login again." });
    }
    // END FIX

    console.log('POST comment user:', req.user, 'Parsed ID:', userId);

    const comment = new Comment({
        post_id: req.body.post_id,
        commenter_id: userId, // Handle various token paylod structures
        text: req.body.text
    });

    try {
        const savedComment = await comment.save();
        // Populate the commenter info before returning so frontend can display immediately
        const populatedComment = await savedComment.populate('commenter_id', 'username email');
        console.log('Populated comment owner:', populatedComment.commenter_id);
        res.json(populatedComment);
    } catch (err) {
        console.error('Error saving comment:', err);
        res.status(400).json({ message: err.message });
    }
});

// PATCH edit a comment
router.patch('/:commentId', verify, async (req, res) => {
    try {
        const comment = await Comment.findById(req.params.commentId);
        if (!comment) return res.status(404).json({ message: "Comment not found" });

        // Check ownership
        // Assuming req.user._id is the id from token.
        // comment.commenter_id might be an object or string depending on population or not. 
        // Since we didn't populate it here, it's an ObjectId.
        const requestUserId = req.user._id || req.user.id || req.user;

        if (comment.commenter_id.toString() !== requestUserId.toString()) {
            return res.status(403).json({ message: "You can only edit your own comments" });
        }

        if (req.body.text) {
            comment.text = req.body.text;
            comment.is_edited = true;
        }

        const updatedComment = await comment.save();
        res.json(updatedComment);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
