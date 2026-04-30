import mongoose from "mongoose";

const RecordingSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["Zoom", "Google Meet", "Screen Recording", "Other"],
      required: true,
    },
    url: {
      type: String,
      default: "",
      trim: true,
    },
    fileName: {
      type: String,
      default: "",
      trim: true,
    },
    uploadedAt: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { _id: false },
);

const FollowUpSchema = new mongoose.Schema(
  {
    date: {
      type: String,
      default: "",
      trim: true,
    },
    time: {
      type: String,
      default: "",
      trim: true,
    },
    type: {
      type: String,
      enum: ["Call", "Meeting", "Proposal", "Email", "WhatsApp", "SMS", "Other"],
      default: "Call",
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
    reminder: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false },
);

const DemoSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    clientName: {
      type: String,
      required: true,
      trim: true,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      default: "",
      trim: true,
    },
    email: {
      type: String,
      default: "",
      trim: true,
    },
    industry: {
      type: String,
      default: "",
      trim: true,
    },
    location: {
      type: String,
      default: "",
      trim: true,
    },
    productDemoed: {
      type: String,
      default: "",
      trim: true,
    },
    demoDate: {
      type: String,
      required: true,
      trim: true,
    },
    demoTime: {
      type: String,
      default: "",
      trim: true,
    },
    demoMode: {
      type: String,
      enum: ["Online", "Onsite", "Phone", "Hybrid"],
      default: "Online",
    },
    demoDuration: {
      type: String,
      default: "",
      trim: true,
    },
    salesPerson: {
      type: String,
      default: "",
      trim: true,
    },
    requirementNotes: {
      type: String,
      default: "",
      trim: true,
    },
    modulesNeeded: {
      type: String,
      default: "",
      trim: true,
    },
    customizationRequired: {
      type: String,
      default: "",
      trim: true,
    },
    expectedBudget: {
      type: String,
      default: "",
      trim: true,
    },
    timeline: {
      type: String,
      default: "",
      trim: true,
    },
    specialFeatures: {
      type: String,
      default: "",
      trim: true,
    },
    feedback: {
      type: String,
      default: "",
      trim: true,
    },
    interestLevel: {
      type: String,
      enum: ["Hot Lead", "Warm Lead", "Cold Lead", ""],
      default: "",
    },
    status: {
      type: String,
      enum: [
        "Scheduled",
        "Demo Completed",
        "Client Interested",
        "Follow-up Required",
        "Negotiation",
        "Converted to Client",
        "Not Interested",
      ],
      default: "Scheduled",
    },
    nextFollowUpDate: {
      type: String,
      default: "",
      trim: true,
    },
    nextFollowUpTime: {
      type: String,
      default: "",
      trim: true,
    },
    nextFollowUpType: {
      type: String,
      enum: ["Call", "Meeting", "Proposal", "Email", "WhatsApp", "SMS", "Other", ""],
      default: "",
    },
    nextFollowUpNotes: {
      type: String,
      default: "",
      trim: true,
    },
    reminderChannels: {
      email: { type: Boolean, default: true },
      whatsapp: { type: Boolean, default: false },
      sms: { type: Boolean, default: false },
    },
    reminderOffsets: {
      dayBefore: { type: Boolean, default: true },
      hourBefore: { type: Boolean, default: true },
      demoTenMinutesBefore: { type: Boolean, default: true },
      followUpThirtyMinutesBefore: { type: Boolean, default: true },
      followUpFiveMinutesBefore: { type: Boolean, default: true },
    },
    followUps: {
      type: [FollowUpSchema],
      default: [],
    },
    recordings: {
      type: [RecordingSchema],
      default: [],
    },
    meetingLink: {
      type: String,
      default: "",
      trim: true,
    },
    calendarEventId: {
      type: String,
      default: "",
      trim: true,
    },
    calendarHtmlLink: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true },
);

const Demo = mongoose.model("Demo", DemoSchema);
export default Demo;
