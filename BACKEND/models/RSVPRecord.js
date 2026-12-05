const mongoose = require('mongoose');

const memberSnapshotSchema = new mongoose.Schema(
  {
    participantId: { type: String, default: '' },
    name: { type: String, default: '', trim: true },
    email: { type: String, default: '', lowercase: true, trim: true },
    mobile: { type: String, default: '', trim: true },
    college: { type: String, default: '', trim: true },
    course: { type: String, default: '', trim: true },
    year: { type: String, default: '', trim: true },
    branch: { type: String, default: '', trim: true }
  },
  { _id: false }
);

const rsvpParticipantResponseSchema = new mongoose.Schema(
  {
    participantId: { type: String, required: true },
    participantRole: {
      type: String,
      enum: ['leader', 'solo', 'member'],
      required: true
    },
    originalParticipantId: { type: String, required: true },
    currentParticipantId: { type: String, required: true },
    attendanceStatus: {
      type: String,
      enum: ['pending', 'will_attend', 'will_not_attend'],
      default: 'pending'
    },
    replacementStatus: {
      type: String,
      enum: ['none', 'replaced'],
      default: 'none'
    },
    previousMemberSnapshot: {
      type: memberSnapshotSchema,
      default: null
    },
    currentMemberSnapshot: {
      type: memberSnapshotSchema,
      required: true
    },
    confirmedAt: {
      type: Date,
      default: null
    }
  },
  { _id: false }
);

const rsvpRecordSchema = new mongoose.Schema(
  {
    registrationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EventTeam',
      required: true,
      unique: true
    },
    eventId: {
      type: String,
      required: true,
      index: true
    },
    teamId: {
      type: String,
      required: true,
      index: true
    },
    studentAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudentAccount',
      default: null,
      index: true
    },
    participantResponses: {
      type: [rsvpParticipantResponseSchema],
      default: []
    },
    status: {
      type: String,
      enum: [
        'not_initiated',
        'awaiting_response',
        'in_progress',
        'submitted',
        'verification_pending',
        'verified',
        'closed'
      ],
      default: 'not_initiated',
      index: true
    },
    eligibilityStatus: {
      type: String,
      enum: ['pending_evaluation', 'eligible', 'requires_admin_review', 'ineligible'],
      default: 'pending_evaluation',
      index: true
    },
    adminReviewReasons: {
      type: [String],
      default: []
    },
    adminReviewedBy: {
      type: String,
      default: ''
    },
    adminReviewedAt: {
      type: Date,
      default: null
    },
    adminReviewResolutionNote: {
      type: String,
      default: ''
    },
    confirmedParticipantCount: {
      type: Number,
      default: 0,
      min: 0
    },
    notAttendingCount: {
      type: Number,
      default: 0,
      min: 0
    },
    replacementCount: {
      type: Number,
      default: 0,
      min: 0
    },
    currentRound: {
      type: Number,
      default: 0,
      min: 0,
      max: 3,
      index: true
    },
    round1InitiatedAt: { type: Date, default: null },
    round2InitiatedAt: { type: Date, default: null },
    round3InitiatedAt: { type: Date, default: null },
    round1EmailStatus: { type: String, default: 'not_sent' },
    round2EmailStatus: { type: String, default: 'not_sent' },
    round3EmailStatus: { type: String, default: 'not_sent' },
    lastEmailStatus: { type: String, default: 'not_sent', index: true },
    lastEmailSentAt: { type: Date, default: null },
    submittedAt: { type: Date, default: null },
    initialSubmittedAt: { type: Date, default: null },
    lastResponseAt: { type: Date, default: null },
    lockedAt: { type: Date, default: null },
    declarationAccepted: { type: Boolean, default: false },
    declarationAcceptedAt: { type: Date, default: null },
    submissionIdempotencyKey: { type: String, default: '' },
    version: { type: Number, default: 1 }
  },
  { timestamps: true }
);

rsvpRecordSchema.index({ eventId: 1, status: 1 });
rsvpRecordSchema.index({ eventId: 1, eligibilityStatus: 1 });
rsvpRecordSchema.index({ currentRound: 1, status: 1 });

module.exports = mongoose.model('RSVPRecord', rsvpRecordSchema);
