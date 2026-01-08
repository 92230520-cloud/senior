const mongoose = require('mongoose');

const AISuggestionSchema = mongoose.Schema({
    userID: {
        type: String,
        required: true,
    },
    title: {
        type: String,
        default: '',
    },
    description: {
        type: String,
        required: true,
    },
    suggestedCategoryId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Categories',
        required: true,
    },
    suggestedCategoryName: {
        type: String,
        required: true,
    },
    aiScore: {
        type: Number,
        required: true,
    },
    confidence: {
        type: String,
        enum: ['low', 'medium', 'high'],
        required: true,
    },
    aiLabel: {
        type: String,
        default: '',
    },
    wasAccepted: {
        type: Boolean,
        default: null, // null = not yet decided, true = user accepted, false = user rejected
    },
    date: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model('AISuggestions', AISuggestionSchema);

