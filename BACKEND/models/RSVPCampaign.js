const mongoose = require('mongoose');

const rsvpCampaignSchema = new mongoose.Schema(
  {
    roundNumber: {
      type: Number,
      required: true,
      enum: [1, 2, 3],
      index: true
    },
    eventIds: {
      type: [String],
      default: []
    },
    selectedRegistrationIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'EventTeam'
      }
    ],
    filterSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    scheduledAt: {
      type: Date,
      required: true,
      index: true
    },
    submissionDeadline: {
      type: Date,
      required: true
    },
    campaignStatus: {
      type: String,
      enum: ['scheduled', 'processing', 'completed', 'partial_failed', 'cancelled', 'failed'],
      default: 'scheduled',
      index: true
    },
    campaignKey: {
      type: String,
      default: '',
      index: true
    },
    createdBy: {
      type: String,
      default: 'Admin'
    },
    recipientCount: {
      type: Number,
      default: 0
    },
    sentCount: {
      type: Number,
      default: 0
    },
    queuedCount: {
      type: Number,
      default: 0
    },
    failedCount: {
      type: Number,
      default: 0
    },
    skippedCount: {
      type: Number,
      default: 0
    },
    notes: {
      type: String,
      default: ''
    },
    cancelledAt: {
      type: Date,
      default: null
    },
    cancelledBy: {
      type: String,
      default: ''
    },
    completedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

rsvpCampaignSchema.index({ campaignStatus: 1, scheduledAt: 1 });

module.exports = mongoose.model('RSVPCampaign', rsvpCampaignSchema);
