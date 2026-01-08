const mongoose = require('mongoose');

const NotificationSchema = mongoose.Schema({
    recipientID: {
        type: String,
        required: true,
    },
    recipientUsername: {
        type: String,
        required: true,
    },
    type: {
        type: String,
        enum: [
            'new_report',
            'report_action',
            'new_announcement' // ✅ added
        ],
        required: true,
    },
    title: {
        type: String,
        required: true,
    },
    message: {
        type: String,
        required: true,
    },
    data: {
        type: Object,
        default: {} // can store announcementID or anything later
    },
    read: {
        type: Boolean,
        default: false,
    },
    date: {
        type: Date,
        default: Date.now,
    }
});

module.exports = mongoose.model('Notifications', NotificationSchema);
