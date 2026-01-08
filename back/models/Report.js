const mongoose = require('mongoose');

const ReportSchema = mongoose.Schema({
    postID: {
        type: String,
        required: true,
    },
    postTitle: {
        type: String,
        required: true,
    },
    postImage: {
        type: String,
        required: true,
    },
    reporterID: {
        type: String,
        required: true,
    },
    reporterUsername: {
        type: String,
        required: true,
    },
    reason: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['pending', 'resolved', 'ignored'],
        default: 'pending'
    },
    date: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Reports', ReportSchema);

