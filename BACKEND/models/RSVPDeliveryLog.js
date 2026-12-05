const mongoose = require('mongoose');

const rsvpDeliveryLogSchema = new mongoose.Schema(
  {
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RSVPCampaign',
      required: true,
      index: true
    },
    registrationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EventTeam',
      required: true,
      index: true
    },
    teamId: {
      type: String,
      default: '',
      index: true
    },
    eventId: {
      type: String,
      default: '',
      index: true
    },
    recipient: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    roundNumber: {
      type: Number,
      required: true,
      enum: [1, 2, 3],
      index: true
    },
    deliveryStatus: {
      type: String,
      enum: ['queued', 'sending', 'sent', 'failed'],
      default: 'queued',
      index: true
    },
    providerMessageId: {
      type: String,
      default: ''
    },
    sentVia: {
      type: String,
      default: ''
    },
    emailLogId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmailLog',
      default: null
    },
    retryCount: {
      type: Number,
      default: 0
    },
    isRetry: {
      type: Boolean,
      default: false
    },
    sentAt: {
      type: Date,
      default: null
    },
    failureReason: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

rsvpDeliveryLogSchema.index({ campaignId: 1, deliveryStatus: 1 });
rsvpDeliveryLogSchema.index({ registrationId: 1, roundNumber: 1, createdAt: -1 });

module.exports = mongoose.model('RSVPDeliveryLog', rsvpDeliveryLogSchema);
