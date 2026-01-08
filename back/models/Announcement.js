const mongoose = require('mongoose');

const AnnouncementSchema = mongoose.Schema({
    title: {
        type: String,
        required: true,
    },
    content: {
        type: String,
        required: true,
    },
    adminID: {
        type: String,
        required: true,
    },
    adminUsername: {
        type: String,
        required: true,
    },
    date: {
        type: Date,
        default: Date.now
    },
    isActive: {
        type: Boolean,
        default: true
    }
});

module.exports = mongoose.model('Announcements', AnnouncementSchema);

