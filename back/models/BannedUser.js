const mongoose = require('mongoose');

const BannedUserSchema = mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Users',
        required: true
    },
    email: {
        type: String,
        required: true
    },
    bannedAt: {
        type: Date,
        default: Date.now
    },
    bannedFrom: {
        type: Date,
        default: Date.now
    },
    bannedTo: {
        type: Date
    },
    reason: {
        type: String
    },
    bannedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Users'
    }
});

module.exports = mongoose.model('BannedUser', BannedUserSchema);
