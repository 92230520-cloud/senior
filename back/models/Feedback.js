const mongoose = require('mongoose');

const FeedbackSchema = mongoose.Schema({
    userID: {
        type: String,
        required: true,
    },
    username: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
    },
    message: {
        type: String,
        required: true,
        minlength: 10,
        maxlength: 2000,
    },
    date: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Feedbacks', FeedbackSchema);

