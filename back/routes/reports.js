const express = require('express');
const router = express.Router();
const Report = require('../models/Report');
const Post = require('../models/Post');
const verify = require('./verifyToken');
const verifyAdmin = require('./verifyAdmin');
const { sendNotificationToAdmins, sendNotification } = require('../utils/notificationService');

// Get all reports (admin only)
router.get('/', verifyAdmin, async (req, res) => {
    try {
        const reports = await Report.find().sort({ date: -1 });
        res.json(reports || []);
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});

// Get pending reports (admin only)
router.get('/pending', verifyAdmin, async (req, res) => {
    try {
        const reports = await Report.find({ status: 'pending' }).sort({ date: -1 });
        res.json(reports || []);
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});

// Get reports for a specific post
router.get('/post/:postId', verifyAdmin, async (req, res) => {
    try {
        const reports = await Report.find({ postID: req.params.postId }).sort({ date: -1 });
        res.json(reports || []);
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});

// Check if user already reported a post
router.get('/check/:postId/:userId', verify, async (req, res) => {
    try {
        const existingReport = await Report.findOne({
            postID: req.params.postId,
            reporterID: req.params.userId
        });
        res.json({ reported: !!existingReport });
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});

// Create new report (authenticated users)
router.post('/', verify, async (req, res) => {
    try {
        const required = ['postID', 'postTitle', 'postImage', 'reporterID', 'reporterUsername', 'reason'];
        for (const field of required) {
            if (!req.body[field]) {
                return res.status(400).json({ message: `Missing field: ${field}` });
            }
        }

        // Check if user already reported this post
        const existingReport = await Report.findOne({
            postID: req.body.postID,
            reporterID: req.body.reporterID
        });

        if (existingReport) {
            return res.status(400).json({ message: 'You have already reported this post' });
        }

        const report = new Report({
            postID: req.body.postID,
            postTitle: req.body.postTitle,
            postImage: req.body.postImage,
            reporterID: req.body.reporterID,
            reporterUsername: req.body.reporterUsername,
            reason: req.body.reason,
            description: req.body.description || ''
        });

        const savedReport = await report.save();
        
        // Send notification to admins
        try {
            const io = req.app.get('io');
            const onlineUsers = req.app.get('onlineUsers');
            await sendNotificationToAdmins({
                type: 'new_report',
                title: 'New Post Report',
                message: `User ${req.body.reporterUsername} reported post "${req.body.postTitle}"`,
                data: {
                    reportId: savedReport._id,
                    postId: req.body.postID,
                    reporterUsername: req.body.reporterUsername,
                    reason: req.body.reason,
                    description: req.body.description || ''
                }
            }, io, onlineUsers);
        } catch (notificationError) {
            console.error('Error sending admin notification:', notificationError);
            // Don't fail the report creation if notification fails
        }
        
        return res.json(savedReport);
    } catch (err) {
        return res.status(500).json({ message: err.message || String(err) });
    }
});

// Update report status (admin only)
router.patch('/:id', verifyAdmin, async (req, res) => {
    try {
        const updateFields = {
            status: req.body.status
        };

        const updatedReport = await Report.findByIdAndUpdate(
            req.params.id,
            { $set: updateFields },
            { new: true }
        );

        if (!updatedReport) {
            return res.status(404).json({ message: 'Report not found' });
        }

        // Send notification to the user who reported
        try {
            const io = req.app.get('io');
            const onlineUsers = req.app.get('onlineUsers');
            let message = '';
            if (req.body.status === 'ignored') {
                message = `Your report for post "${updatedReport.postTitle}" has been reviewed and ignored.`;
            } else if (req.body.status === 'resolved') {
                message = `Your report for post "${updatedReport.postTitle}" has been resolved.`;
            }

            if (message) {
                await sendNotification({
                    recipientID: updatedReport.reporterID,
                    recipientUsername: updatedReport.reporterUsername,
                    type: 'report_action',
                    title: 'Report Update',
                    message: message,
                    data: {
                        reportId: updatedReport._id,
                        postId: updatedReport.postID,
                        status: req.body.status,
                        postTitle: updatedReport.postTitle
                    }
                }, io, onlineUsers);
            }
        } catch (notificationError) {
            console.error('Error sending user notification:', notificationError);
            // Don't fail the report update if notification fails
        }

        return res.json(updatedReport);
    } catch (err) {
        return res.status(500).json({ message: err.message || String(err) });
    }
});

// Delete report (admin only)
router.delete('/:id', verifyAdmin, async (req, res) => {
    try {
        const deletedReport = await Report.findByIdAndDelete(req.params.id);
        if (!deletedReport) {
            return res.status(404).json({ message: 'Report not found' });
        }
        res.json({ message: 'Report deleted successfully', report: deletedReport });
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});

// Delete post and its reports (admin only)
router.post('/delete-post/:postId', verifyAdmin, async (req, res) => {
    try {
        // Delete the post
        const deletedPost = await Post.findByIdAndDelete(req.params.postId);
        
        if (!deletedPost) {
            return res.status(404).json({ message: 'Post not found' });
        }

        // Get all pending reports for this post before updating
        const pendingReports = await Report.find({ 
            postID: req.params.postId, 
            status: 'pending' 
        });

        // Update all reports for this post to resolved
        await Report.updateMany(
            { postID: req.params.postId, status: 'pending' },
            { $set: { status: 'resolved' } }
        );

        // Send notifications to users who reported this post
        try {
            const io = req.app.get('io');
            const onlineUsers = req.app.get('onlineUsers');
            for (const report of pendingReports) {
                await sendNotification({
                    recipientID: report.reporterID,
                    recipientUsername: report.reporterUsername,
                    type: 'report_action',
                    title: 'Report Update',
                    message: `Your report for post "${report.postTitle}" has been resolved - the post has been deleted.`,
                    data: {
                        reportId: report._id,
                        postId: report.postID,
                        status: 'resolved',
                        postTitle: report.postTitle
                    }
                }, io, onlineUsers);
            }
        } catch (notificationError) {
            console.error('Error sending user notifications for deleted post:', notificationError);
            // Don't fail the post deletion if notifications fail
        }

        res.json({ 
            message: 'Post deleted successfully and reports marked as resolved',
            post: deletedPost
        });
    } catch (err) {
        res.status(500).json({ message: err.message || String(err) });
    }
});

module.exports = router;

