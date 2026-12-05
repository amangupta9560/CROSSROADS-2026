const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000
    },
    priority: {
      type: String,
      enum: ['normal', 'important', 'urgent'],
      default: 'normal',
      index: true
    },
    targetType: {
      type: String,
      enum: ['global', 'event', 'team'],
      default: 'global',
      index: true
    },
    eventIds: {
      type: [String],
      default: []
    },
    registrationIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'EventTeam'
      }
    ],
    attachmentUrl: {
      type: String,
      default: '',
      trim: true
    },
    attachmentLabel: {
      type: String,
      default: '',
      trim: true
    },
    publishedBy: {
      type: String,
      default: 'Admin'
    },
    publishedAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    status: {
      type: String,
      enum: ['published', 'draft', 'archived'],
      default: 'published',
      index: true
    }
  },
  { timestamps: true }
);

announcementSchema.index({ status: 1, targetType: 1, publishedAt: -1 });
announcementSchema.index({ eventIds: 1, publishedAt: -1 });

module.exports = mongoose.model('Announcement', announcementSchema);
