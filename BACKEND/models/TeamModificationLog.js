const mongoose = require('mongoose');

const teamModificationLogSchema = new mongoose.Schema(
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
    participantId: {
      type: String,
      default: ''
    },
    modificationType: {
      type: String,
      enum: [
        'member_edited',
        'member_removed',
        'rsvp_replacement',
        'rsvp_submitted',
        'project_details_updated',
        'admin_correction',
        'admin_eligibility_review'
      ],
      required: true,
      index: true
    },
    previousData: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    updatedData: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    modifiedBy: {
      type: String,
      required: true
    },
    modifiedByRole: {
      type: String,
      enum: ['student_leader', 'admin', 'system'],
      default: 'student_leader'
    },
    modificationReason: {
      type: String,
      default: ''
    },
    modifiedAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  { timestamps: true }
);

teamModificationLogSchema.index({ registrationId: 1, modifiedAt: -1 });

module.exports = mongoose.model('TeamModificationLog', teamModificationLogSchema);
