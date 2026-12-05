const mongoose = require('mongoose');

const rsvpVerificationLogSchema = new mongoose.Schema(
  {
    registrationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EventTeam',
      required: true,
      index: true
    },
    teamId: {
      type: String,
      required: true,
      index: true
    },
    eventId: {
      type: String,
      required: true,
      index: true
    },
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RSVPCampaign',
      default: null
    },
    roundNumber: {
      type: Number,
      required: true,
      enum: [1, 2, 3]
    },
    verificationStatus: {
      type: String,
      enum: ['submitted', 'acknowledged', 'admin_corrected'],
      default: 'acknowledged'
    },
    acknowledgedAt: {
      type: Date,
      default: Date.now
    },
    acknowledgedByEmail: {
      type: String,
      default: ''
    },
    notes: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

rsvpVerificationLogSchema.index({ registrationId: 1, roundNumber: 1, acknowledgedAt: -1 });

module.exports = mongoose.model('RSVPVerificationLog', rsvpVerificationLogSchema);
