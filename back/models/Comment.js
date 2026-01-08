const mongoose = require('mongoose');
const { Schema } = mongoose;

const CommentSchema = mongoose.Schema({
    post_id: {
        type: Schema.Types.ObjectId,
        ref: 'Posts',
        required: true
    },
    commenter_id: {
        type: Schema.Types.ObjectId,
        ref: 'Users',
        required: true
    },
    text: {
        type: String,
        required: true
    },
    is_edited: {
        type: Boolean,
        default: false
    },
    date: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Comments', CommentSchema);
