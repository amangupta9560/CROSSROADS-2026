/**
 * Predefined editable email templates for Event Coordinators.
 * Selecting any template populates editable Subject, Headline, Urgency, and Message fields
 * pre-filled with active event metadata so coordinators can customize freely or send directly.
 */

export const COORDINATOR_EMAIL_TEMPLATES = [
  {
    id: 'reporting-briefing',
    label: 'Reporting & Venue Briefing',
    badge: 'Popular',
    urgency: 'important',
    suggestedRegStatus: 'all',
    build: ({ eventName, timing, venue, coordinatorName }) => ({
      subject: `[${eventName}] Reporting Instructions, Timing & Venue Details — CROSSROADS 2k27`,
      headline: `Official Reporting Briefing for ${eventName}`,
      message: [
        `Greetings from Team CROSSROADS 2k27!`,
        ``,
        `Please review your mandatory reporting details for ${eventName}:`,
        `• Event Dates / Slot: ${timing || '05 & 06 Feb 2027 (Exact Slot at Desk)'}`,
        `• Venue / Reporting Counter: ${venue || 'HIET Ghaziabad Campus (NH-9)'}`,
        `• Reporting Time: Please report at least 45 minutes prior to event commencement.`,
        ``,
        `Mandatory Checklist:`,
        `1. Carry valid College Photo ID Cards for every participating member.`,
        `2. Keep your Team Registration ID handy for physical check-in verification.`,
        `3. Complete your Student Dashboard details ahead of the fest if any update is pending.`,
        ``,
        `Warm regards,`,
        `${coordinatorName || 'Event Coordinator Team'}`,
        `${eventName} · CROSSROADS 2k27 (HIET Ghaziabad)`
      ].join('\n')
    })
  },
  {
    id: 'rules-kit-reminder',
    label: 'Rules & Pre-Event Checklist',
    badge: 'Briefing',
    urgency: 'normal',
    suggestedRegStatus: 'all',
    build: ({ eventName, timing, venue, coordinatorName }) => ({
      subject: `[${eventName}] Official Guidelines & Preparation Checklist — CROSSROADS 2k27`,
      headline: `Rules & Setup Checklist for ${eventName}`,
      message: [
        `Hello Participants,`,
        ``,
        `Ahead of ${eventName} (${timing || '05 & 06 Feb 2027'} at ${venue || 'HIET Ghaziabad'}), please keep the following guidelines in mind:`,
        ``,
        `• Strict Adherence to Rules: Please review the official event rulebook PDF on the CROSSROADS website/Student Dashboard before arriving.`,
        `• Team Composition: Only verified members listed under your official registration ID will be permitted at the arena.`,
        `• Equipment / Kit Note: Bring all event-specific accessories, chargers, extension cords, or props mentioned in your rules brief.`,
        `• Coordinator Decision: Judges' and organizing coordinators' decisions on rule compliance and time limits will remain final.`,
        ``,
        `Reach out if your squad needs any clarification before event day.`,
        ``,
        `Best wishes,`,
        `${coordinatorName || 'Event Coordinator Team'} · ${eventName}`
      ].join('\n')
    })
  },
  {
    id: 'rsvp-confirmation-reminder',
    label: 'Mandatory RSVP Reminder',
    badge: 'RSVP',
    urgency: 'important',
    suggestedRegStatus: 'all',
    build: ({ eventName, coordinatorName }) => ({
      subject: `[Action Required] Complete Your ${eventName} RSVP on Student Dashboard`,
      headline: `Mandatory Pre-Event Attendance Confirmation (${eventName})`,
      message: [
        `Dear Team Leader & Participants,`,
        ``,
        `To finalize official event-day attendance sheets and arena slot allocations for ${eventName}, please ensure your team leader completes the mandatory RSVP confirmation inside the Student Dashboard:`,
        ``,
        `• Student Portal: https://crossroads-hiet.netlify.app/student/login`,
        `• Step 1: Log in with your Registered Leader Email (or Team ID + Email OTP).`,
        `• Step 2: Review every squad member's details before the modification lock.`,
        `• Step 3: Submit confirmation inside the RSVP tab (Active Window: 25 Jan – 02 Feb 2027 IST).`,
        ``,
        `Note: Teams without completed confirmation may not appear on priority event-day seating/check-in lists.`,
        ``,
        `Regards,`,
        `${coordinatorName || 'Event Coordinator'} · ${eventName}`
      ].join('\n')
    })
  },
  {
    id: 'round-schedule-slot',
    label: 'Slot / Shortlist Schedule Update',
    badge: 'Schedule',
    urgency: 'important',
    suggestedRegStatus: 'verified',
    build: ({ eventName, timing, venue, coordinatorName }) => ({
      subject: `[${eventName}] Confirmed Round Timing & Reporting Slot Update`,
      headline: `Round Schedule & Evaluation Slot — ${eventName}`,
      message: [
        `Congratulations & Greetings,`,
        ``,
        `Here is your updated schedule briefing for ${eventName}:`,
        `• Scheduled Date / Window: ${timing || '05 / 06 Feb 2027 (As per Fest Schedule)'}`,
        `• Reporting Arena / Hall: ${venue || 'HIET Ghaziabad Main Campus'}`,
        `• Check-In Buffer: Report 30–45 minutes before your slot for biometric/sheet verification.`,
        ``,
        `Important Note: Teams arriving late after roll-call closure risk slot forfeiture. Please keep all team members assembled together before entering the arena.`,
        ``,
        `Regards,`,
        `${coordinatorName || 'Coordinator Desk'} · ${eventName}`
      ].join('\n')
    })
  },
  {
    id: 'verification-followup',
    label: 'Verification Follow-Up',
    badge: 'Pending Teams',
    urgency: 'normal',
    suggestedRegStatus: 'pending',
    build: ({ eventName, coordinatorName }) => ({
      subject: `[${eventName}] Registration Verification & Team Details Review`,
      headline: `Complete Registration & Roster Check — ${eventName}`,
      message: [
        `Dear Team Leader,`,
        ``,
        `Your team registration for ${eventName} is currently marked under Verification Review.`,
        `Please sign in to your Student Dashboard (https://crossroads-hiet.netlify.app/student/login) and confirm that:`,
        `1. All participant names, emails, mobile numbers, colleges, courses, and years are accurate.`,
        `2. Any inactive team member is removed prior to the modification deadline.`,
        `3. Team Leader contact number remains active on WhatsApp for desk coordination.`,
        ``,
        `Reply to this email or contact your event coordinator if any detail needs administrative assistance.`,
        ``,
        `Thanks & Regards,`,
        `${coordinatorName || 'Event Coordinator Team'} · ${eventName}`
      ].join('\n')
    })
  },
  {
    id: 'urgent-venue-timing-alert',
    label: 'Urgent Venue / Time Alert',
    badge: 'Urgent',
    urgency: 'urgent',
    suggestedRegStatus: 'all',
    build: ({ eventName, timing, venue, coordinatorName }) => ({
      subject: `[URGENT UPDATE] Important Notice for ${eventName} — CROSSROADS 2k27`,
      headline: `Urgent Coordination Notice — ${eventName}`,
      message: [
        `Attention ${eventName} Teams,`,
        ``,
        `Please take immediate note of this urgent update regarding ${eventName}:`,
        `• Revised / Confirmed Venue: ${venue || '[Specify Room / Ground / Block Here]'}`,
        `• Revised / Confirmed Reporting Time: ${timing || '[Specify Exact Time Here]'}`,
        `• Additional Instructions: [Edit or add specific instructions here before sending]`,
        ``,
        `Kindly share this update with all your squad members immediately.`,
        ``,
        `Urgent Coordination Desk,`,
        `${coordinatorName || 'Event Coordinator'} · ${eventName}`
      ].join('\n')
    })
  }
];
