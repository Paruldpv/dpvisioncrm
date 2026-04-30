import Demo from "../models/demo.model.js";

const allowedStatuses = [
  "Scheduled",
  "Demo Completed",
  "Client Interested",
  "Follow-up Required",
  "Negotiation",
  "Converted to Client",
  "Not Interested",
];

const allowedModes = ["Online", "Onsite", "Phone", "Hybrid"];
const allowedInterest = ["Hot Lead", "Warm Lead", "Cold Lead", ""];
const allowedFollowUpTypes = ["Call", "Meeting", "Proposal", "Email", "WhatsApp", "SMS", "Other", ""];
const allowedRecordingTypes = ["Zoom", "Google Meet", "Screen Recording", "Other"];

const buildDemoId = () => `demo-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

const sanitizeString = (value) => (value === undefined || value === null ? "" : String(value).trim());

export const getDemos = async (_req, res) => {
  try {
    const demos = await Demo.find().sort({ demoDate: 1, demoTime: 1 }).lean();
    return res.status(200).json({ demos });
  } catch (error) {
    console.error("Error fetching demos:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const getDemoById = async (req, res) => {
  try {
    const { id } = req.params;
    const demo = await Demo.findOne({ id }).lean();
    if (!demo) {
      return res.status(404).json({ message: "Demo not found" });
    }
    return res.status(200).json({ demo });
  } catch (error) {
    console.error("Error fetching demo:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const createDemo = async (req, res) => {
  try {
    const {
      clientName,
      companyName,
      phone = "",
      email = "",
      industry = "",
      location = "",
      productDemoed = "",
      demoDate,
      demoTime = "",
      demoMode = "Online",
      demoDuration = "",
      salesPerson = "",
      requirementNotes = "",
      modulesNeeded = "",
      customizationRequired = "",
      expectedBudget = "",
      timeline = "",
      specialFeatures = "",
      feedback = "",
      interestLevel = "",
      status = "Scheduled",
      nextFollowUpDate = "",
      nextFollowUpTime = "",
      nextFollowUpType = "",
      nextFollowUpNotes = "",
      reminderChannels = {},
      reminderOffsets = {},
      followUps = [],
      recordings = [],
      meetingLink = "",
      calendarEventId = "",
      calendarHtmlLink = "",
    } = req.body;

    if (!clientName || !companyName || !demoDate) {
      return res.status(400).json({ message: "clientName, companyName, and demoDate are required" });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid demo status" });
    }

    if (!allowedModes.includes(demoMode)) {
      return res.status(400).json({ message: "Invalid demo mode" });
    }

    if (!allowedInterest.includes(interestLevel)) {
      return res.status(400).json({ message: "Invalid interest level" });
    }

    if (nextFollowUpType && !allowedFollowUpTypes.includes(nextFollowUpType)) {
      return res.status(400).json({ message: "Invalid follow-up type" });
    }

    const demo = await Demo.create({
      id: buildDemoId(),
      clientName: sanitizeString(clientName),
      companyName: sanitizeString(companyName),
      phone: sanitizeString(phone),
      email: sanitizeString(email),
      industry: sanitizeString(industry),
      location: sanitizeString(location),
      productDemoed: sanitizeString(productDemoed),
      demoDate: sanitizeString(demoDate),
      demoTime: sanitizeString(demoTime),
      demoMode,
      demoDuration: sanitizeString(demoDuration),
      salesPerson: sanitizeString(salesPerson),
      requirementNotes: sanitizeString(requirementNotes),
      modulesNeeded: sanitizeString(modulesNeeded),
      customizationRequired: sanitizeString(customizationRequired),
      expectedBudget: sanitizeString(expectedBudget),
      timeline: sanitizeString(timeline),
      specialFeatures: sanitizeString(specialFeatures),
      feedback: sanitizeString(feedback),
      interestLevel,
      status,
      nextFollowUpDate: sanitizeString(nextFollowUpDate),
      nextFollowUpTime: sanitizeString(nextFollowUpTime),
      nextFollowUpType,
      nextFollowUpNotes: sanitizeString(nextFollowUpNotes),
      reminderChannels: {
        email: Boolean(reminderChannels.email ?? true),
        whatsapp: Boolean(reminderChannels.whatsapp ?? false),
        sms: Boolean(reminderChannels.sms ?? false),
      },
      reminderOffsets: {
        dayBefore: Boolean(reminderOffsets.dayBefore ?? true),
        hourBefore: Boolean(reminderOffsets.hourBefore ?? true),
        demoTenMinutesBefore: Boolean(reminderOffsets.demoTenMinutesBefore ?? true),
        followUpThirtyMinutesBefore: Boolean(reminderOffsets.followUpThirtyMinutesBefore ?? true),
        followUpFiveMinutesBefore: Boolean(reminderOffsets.followUpFiveMinutesBefore ?? true),
      },
      followUps: Array.isArray(followUps) ? followUps : [],
      recordings: Array.isArray(recordings) ? recordings : [],
      meetingLink: sanitizeString(meetingLink),
      calendarEventId: sanitizeString(calendarEventId),
      calendarHtmlLink: sanitizeString(calendarHtmlLink),
    });

    return res.status(201).json({ demo });
  } catch (error) {
    console.error("Error creating demo:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateDemo = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = {};

    if (req.body.clientName !== undefined) updates.clientName = sanitizeString(req.body.clientName);
    if (req.body.companyName !== undefined) updates.companyName = sanitizeString(req.body.companyName);
    if (req.body.phone !== undefined) updates.phone = sanitizeString(req.body.phone);
    if (req.body.email !== undefined) updates.email = sanitizeString(req.body.email);
    if (req.body.industry !== undefined) updates.industry = sanitizeString(req.body.industry);
    if (req.body.location !== undefined) updates.location = sanitizeString(req.body.location);
    if (req.body.productDemoed !== undefined) updates.productDemoed = sanitizeString(req.body.productDemoed);
    if (req.body.demoDate !== undefined) updates.demoDate = sanitizeString(req.body.demoDate);
    if (req.body.demoTime !== undefined) updates.demoTime = sanitizeString(req.body.demoTime);
    if (req.body.demoDuration !== undefined) updates.demoDuration = sanitizeString(req.body.demoDuration);
    if (req.body.salesPerson !== undefined) updates.salesPerson = sanitizeString(req.body.salesPerson);
    if (req.body.requirementNotes !== undefined) updates.requirementNotes = sanitizeString(req.body.requirementNotes);
    if (req.body.modulesNeeded !== undefined) updates.modulesNeeded = sanitizeString(req.body.modulesNeeded);
    if (req.body.customizationRequired !== undefined) updates.customizationRequired = sanitizeString(req.body.customizationRequired);
    if (req.body.expectedBudget !== undefined) updates.expectedBudget = sanitizeString(req.body.expectedBudget);
    if (req.body.timeline !== undefined) updates.timeline = sanitizeString(req.body.timeline);
    if (req.body.specialFeatures !== undefined) updates.specialFeatures = sanitizeString(req.body.specialFeatures);
    if (req.body.feedback !== undefined) updates.feedback = sanitizeString(req.body.feedback);
    if (req.body.nextFollowUpDate !== undefined) updates.nextFollowUpDate = sanitizeString(req.body.nextFollowUpDate);
    if (req.body.nextFollowUpTime !== undefined) updates.nextFollowUpTime = sanitizeString(req.body.nextFollowUpTime);
    if (req.body.nextFollowUpNotes !== undefined) updates.nextFollowUpNotes = sanitizeString(req.body.nextFollowUpNotes);

    if (req.body.demoMode !== undefined) {
      if (!allowedModes.includes(req.body.demoMode)) {
        return res.status(400).json({ message: "Invalid demo mode" });
      }
      updates.demoMode = req.body.demoMode;
    }

    if (req.body.status !== undefined) {
      if (!allowedStatuses.includes(req.body.status)) {
        return res.status(400).json({ message: "Invalid demo status" });
      }
      updates.status = req.body.status;
    }

    if (req.body.interestLevel !== undefined) {
      if (!allowedInterest.includes(req.body.interestLevel)) {
        return res.status(400).json({ message: "Invalid interest level" });
      }
      updates.interestLevel = req.body.interestLevel;
    }

    if (req.body.nextFollowUpType !== undefined) {
      if (req.body.nextFollowUpType && !allowedFollowUpTypes.includes(req.body.nextFollowUpType)) {
        return res.status(400).json({ message: "Invalid follow-up type" });
      }
      updates.nextFollowUpType = req.body.nextFollowUpType;
    }

    if (req.body.reminderChannels !== undefined) {
      updates.reminderChannels = {
        email: Boolean(req.body.reminderChannels.email ?? true),
        whatsapp: Boolean(req.body.reminderChannels.whatsapp ?? false),
        sms: Boolean(req.body.reminderChannels.sms ?? false),
      };
    }

    if (req.body.reminderOffsets !== undefined) {
      updates.reminderOffsets = {
        dayBefore: Boolean(req.body.reminderOffsets.dayBefore ?? true),
        hourBefore: Boolean(req.body.reminderOffsets.hourBefore ?? true),
        demoTenMinutesBefore: Boolean(req.body.reminderOffsets.demoTenMinutesBefore ?? true),
        followUpThirtyMinutesBefore: Boolean(req.body.reminderOffsets.followUpThirtyMinutesBefore ?? true),
        followUpFiveMinutesBefore: Boolean(req.body.reminderOffsets.followUpFiveMinutesBefore ?? true),
      };
    }

    if (req.body.followUps !== undefined) {
      updates.followUps = Array.isArray(req.body.followUps) ? req.body.followUps : [];
    }

    if (req.body.recordings !== undefined) {
      updates.recordings = Array.isArray(req.body.recordings) ? req.body.recordings : [];
    }

    if (req.body.meetingLink !== undefined) updates.meetingLink = sanitizeString(req.body.meetingLink);
    if (req.body.calendarEventId !== undefined) updates.calendarEventId = sanitizeString(req.body.calendarEventId);
    if (req.body.calendarHtmlLink !== undefined) updates.calendarHtmlLink = sanitizeString(req.body.calendarHtmlLink);

    const demo = await Demo.findOneAndUpdate({ id }, updates, {
      new: true,
      runValidators: true,
    });

    if (!demo) {
      return res.status(404).json({ message: "Demo not found" });
    }

    return res.status(200).json({ demo });
  } catch (error) {
    console.error("Error updating demo:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const addFollowUp = async (req, res) => {
  try {
    const { id } = req.params;
    const { date, time = "", type = "Call", notes = "", reminder = false } = req.body;

    if (!date) {
      return res.status(400).json({ message: "Follow-up date is required" });
    }

    if (!allowedFollowUpTypes.includes(type)) {
      return res.status(400).json({ message: "Invalid follow-up type" });
    }

    const demo = await Demo.findOne({ id });
    if (!demo) {
      return res.status(404).json({ message: "Demo not found" });
    }

    demo.followUps.push({
      date: sanitizeString(date),
      time: sanitizeString(time),
      type,
      notes: sanitizeString(notes),
      reminder: Boolean(reminder),
    });

    demo.nextFollowUpDate = sanitizeString(date);
    demo.nextFollowUpTime = sanitizeString(time);
    demo.nextFollowUpType = type;
    demo.nextFollowUpNotes = sanitizeString(notes);

    await demo.save();
    return res.status(200).json({ demo });
  } catch (error) {
    console.error("Error adding follow-up:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const addRecording = async (req, res) => {
  try {
    const { id } = req.params;
    const { type, url = "", fileName = "", uploadedAt = "" } = req.body;

    if (!type || !allowedRecordingTypes.includes(type)) {
      return res.status(400).json({ message: "Invalid recording type" });
    }

    if (!url && !fileName) {
      return res.status(400).json({ message: "Recording url or fileName is required" });
    }

    const demo = await Demo.findOne({ id });
    if (!demo) {
      return res.status(404).json({ message: "Demo not found" });
    }

    demo.recordings.push({
      type,
      url: sanitizeString(url),
      fileName: sanitizeString(fileName),
      uploadedAt: sanitizeString(uploadedAt || new Date().toISOString()),
    });

    await demo.save();
    return res.status(200).json({ demo });
  } catch (error) {
    console.error("Error adding recording:", error);
    return res.status(500).json({ message: "Server error" });
  }
};
