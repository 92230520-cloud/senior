const mongoose = require('mongoose');
const { Schema } = require('mongoose');

const LocationSchema = mongoose.Schema({
    postID: {
        type: Schema.Types.ObjectId,
        ref: 'Posts',
        required: true,
        unique: true
    },
    lat: {
        type: Number,
        required: true
    },
    lng: {
        type: Number,
        required: true
    },
    date: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Locations', LocationSchema);

