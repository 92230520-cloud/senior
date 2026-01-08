const mongoose = require('mongoose');
const { Schema } = require('mongoose');

const PostImageSchema = new Schema(
  {
    postID: {
      type: Schema.Types.ObjectId,
      ref: 'Posts',
      required: true,
      index: true
    },
    filename: {
      type: String,
      required: true
    },
    order: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

PostImageSchema.index({ postID: 1, order: 1 });

module.exports = mongoose.model('PostImages', PostImageSchema);


