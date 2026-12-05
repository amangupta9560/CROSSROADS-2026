const mongoose = require('mongoose');

const eventAttendanceSnapshotSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      required: true,
      index: true
    },
    snapshotVersion: {
      type: Number,
      required: true,
      min: 1
    },
    confirmedParticipantData: {
      type: [mongoose.Schema.Types.Mixed],
      default: []
    },
    confirmedTeamCount: {
      type: Number,
      default: 0
    },
    confirmedParticipantCount: {
      type: Number,
      default: 0
    },
    flaggedTeamCount: {
      type: Number,
      default: 0
    },
    generatedBy: {
      type: String,
      required: true
    },
    generatedAt: {
      type: Date,
      default: Date.now
    },
    snapshotStatus: {
      type: String,
      enum: ['active', 'superseded'],
      default: 'active',
      index: true
    },
    supersededAt: {
      type: Date,
      default: null
    },
    supersededReason: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

eventAttendanceSnapshotSchema.index({ eventId: 1, snapshotVersion: -1 }, { unique: true });
eventAttendanceSnapshotSchema.index({ eventId: 1, snapshotStatus: 1 });

module.exports = mongoose.model('EventAttendanceSnapshot', eventAttendanceSnapshotSchema);
