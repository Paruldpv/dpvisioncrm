import jwt from "jsonwebtoken";
import { google } from "googleapis";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";
import timezone from "dayjs/plugin/timezone.js";
import Demo from "../models/demo.model.js";
import User from "../models/user.model.js";

dayjs.extend(utc);
dayjs.extend(timezone);

const {
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_REDIRECT_URI,
  GOOGLE_CALENDAR_ID,
  GOOGLE_TIMEZONE,
  SESSION_SECRET,
  CLIENT_APP_URL,
} = process.env;

const calendarId = GOOGLE_CALENDAR_ID || "primary";
const defaultTimeZone = GOOGLE_TIMEZONE || "Asia/Kolkata";
const defaultClientUrl = CLIENT_APP_URL || "http://localhost:3000";

const buildDemoId = () => `demo-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

const createOAuthClient = () =>
  new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI);

const sanitizeString = (value) => (value === undefined || value === null ? "" : String(value).trim());

const isReconnectableGoogleError = (error) => {
  const status = error?.code || error?.response?.status;
  const message = String(error?.message || "").toLowerCase();

  return (
    status === 401 ||
    status === 403 ||
    message.includes("invalid_grant") ||
    message.includes("invalid credentials") ||
    message.includes("token has been expired") ||
    message.includes("reauth") ||
    message.includes("login required")
  );
};

const resolveReturnTo = (value) => {
  if (!value) return "";
  try {
    const base = new URL(defaultClientUrl);
    const resolved = new URL(value, base);
    if (resolved.origin !== base.origin) return "";
    return resolved.toString();
  } catch (error) {
    return "";
  }
};

const buildRedirectUrl = (returnTo, demoId) => {
  const target = resolveReturnTo(returnTo) || defaultClientUrl;
  const url = new URL(target);
  url.searchParams.set("google", "connected");
  if (demoId) {
    url.searchParams.set("demoId", demoId);
  }
  return url.toString();
};

const getAuthUrlForUser = (userId, options = {}) => {
  if (!SESSION_SECRET) {
    throw new Error("SESSION_SECRET not configured");
  }
  const payload = {
    sub: userId,
    returnTo: resolveReturnTo(options.returnTo),
    demoId: options.demoId || "",
  };
  const state = jwt.sign(payload, SESSION_SECRET, { expiresIn: "10m" });
  const oauth2Client = createOAuthClient();
  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: [
      "https://www.googleapis.com/auth/calendar.events",
      "https://www.googleapis.com/auth/calendar.readonly",
    ],
    state,
  });
};

const parseDurationMinutes = (value) => {
  if (!value) return 45;
  const match = String(value).match(/(\d+)/);
  if (!match) return 45;
  const minutes = Number(match[1]);
  return Number.isFinite(minutes) && minutes > 0 ? minutes : 45;
};

const buildDateTime = (date, time, minutesToAdd) => {
  const safeTime = time && time.trim() ? time : "09:00";
  const start = dayjs.tz(`${date} ${safeTime}`, "YYYY-MM-DD HH:mm", defaultTimeZone);
  if (!start.isValid()) {
    return { start: "", end: "" };
  }
  const end = start.add(minutesToAdd, "minute");
  return {
    start: start.toISOString(),
    end: end.toISOString(),
  };
};

const formatDatePart = (value, timeZone) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);

const formatTimePart = (value, timeZone) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(value);

const extractEventDateTime = (event) => {
  const startDateTime = event.start?.dateTime;
  if (startDateTime) {
    const start = new Date(startDateTime);
    return {
      demoDate: formatDatePart(start, event.start?.timeZone || defaultTimeZone),
      demoTime: formatTimePart(start, event.start?.timeZone || defaultTimeZone),
    };
  }

  if (event.start?.date) {
    return {
      demoDate: sanitizeString(event.start.date),
      demoTime: "",
    };
  }

  return {
    demoDate: "",
    demoTime: "",
  };
};

const buildDemoSummary = (demo) => `${demo.companyName} Demo [${demo.id}]`;

const buildDemoDescription = (demo) =>
  [
    `CRM Demo ID: ${demo.id}`,
    `Client: ${demo.clientName}`,
    `Company: ${demo.companyName}`,
    demo.phone ? `Phone: ${demo.phone}` : "",
    demo.email ? `Email: ${demo.email}` : "",
    demo.productDemoed ? `Product: ${demo.productDemoed}` : "",
    demo.salesPerson ? `Sales Person: ${demo.salesPerson}` : "",
    demo.requirementNotes ? `Notes: ${demo.requirementNotes}` : "",
  ]
    .filter(Boolean)
    .join("\n");

const findMatchingEvent = (events, demo) =>
  events.find((event) => {
    const summary = sanitizeString(event.summary);
    const description = sanitizeString(event.description);
    return summary.includes(demo.id) || description.includes(`CRM Demo ID: ${demo.id}`);
  });

const getGoogleUser = async (userId) =>
  User.findById(userId).select(
    "+googleAuth.accessToken +googleAuth.refreshToken +googleAuth.scope +googleAuth.tokenType +googleAuth.expiryDate",
  );

const getAuthorizedOAuthClient = async (userId, options = {}) => {
  const user = await getGoogleUser(userId);

  if (!user?.googleAuth?.refreshToken) {
    return {
      authUrl: getAuthUrlForUser(userId, options),
      errorResponse: {
        status: 401,
        body: { message: "Google account not connected", authUrl: getAuthUrlForUser(userId, options) },
      },
    };
  }

  const oauth2Client = createOAuthClient();
  oauth2Client.setCredentials({
    access_token: user.googleAuth.accessToken || undefined,
    refresh_token: user.googleAuth.refreshToken || undefined,
    scope: user.googleAuth.scope || undefined,
    token_type: user.googleAuth.tokenType || undefined,
    expiry_date: user.googleAuth.expiryDate || undefined,
  });

  oauth2Client.on("tokens", async (tokens) => {
    if (!tokens.access_token && !tokens.refresh_token) return;
    await User.findByIdAndUpdate(userId, {
      $set: {
        "googleAuth.accessToken": tokens.access_token || user.googleAuth.accessToken || "",
        "googleAuth.refreshToken": tokens.refresh_token || user.googleAuth.refreshToken || "",
        "googleAuth.scope": tokens.scope || user.googleAuth.scope || "",
        "googleAuth.tokenType": tokens.token_type || user.googleAuth.tokenType || "",
        "googleAuth.expiryDate": tokens.expiry_date || user.googleAuth.expiryDate || 0,
      },
    });
  });

  try {
    await oauth2Client.getAccessToken();
    return { oauth2Client, user };
  } catch (error) {
    if (isReconnectableGoogleError(error)) {
      const authUrl = getAuthUrlForUser(userId, options);
      return {
        authUrl,
        errorResponse: {
          status: 401,
          body: { message: "Reconnect Google account", authUrl },
        },
      };
    }
    throw error;
  }
};

const pickMeetLink = (event) => {
  if (event.hangoutLink) return event.hangoutLink;
  const entryPoints = event.conferenceData?.entryPoints || [];
  const video = entryPoints.find((entry) => entry.entryPointType === "video");
  return video?.uri || "";
};

const ensureGoogleConfig = () => {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) {
    throw new Error("Google OAuth is not configured");
  }
};

const createGoogleMeetEventForDemo = async (calendar, demo) => {
  const minutes = parseDurationMinutes(demo.demoDuration);
  const { start, end } = buildDateTime(demo.demoDate, demo.demoTime, minutes);
  if (!start || !end) {
    throw new Error("Invalid demo date/time");
  }

  const summary = buildDemoSummary(demo);
  const description = buildDemoDescription(demo);
  const attendees = demo.email ? [{ email: sanitizeString(demo.email) }] : [];

  const event = {
    summary,
    description,
    start: { dateTime: start, timeZone: defaultTimeZone },
    end: { dateTime: end, timeZone: defaultTimeZone },
    attendees,
    conferenceData:
      sanitizeString(demo.demoMode).toLowerCase() === "online"
        ? {
            createRequest: {
              requestId: demo.id,
              conferenceSolutionKey: { type: "hangoutsMeet" },
            },
          }
        : undefined,
  };

  const response = await calendar.events.insert({
    calendarId,
    resource: event,
    conferenceDataVersion: 1,
    sendUpdates: attendees.length ? "all" : "none",
  });

  const meetLink = pickMeetLink(response.data);
  const calendarEventId = sanitizeString(response.data.id);
  const calendarHtmlLink = sanitizeString(response.data.htmlLink);

  demo.meetingLink = meetLink;
  demo.calendarEventId = calendarEventId;
  demo.calendarHtmlLink = calendarHtmlLink;
  await demo.save();

  return { demo, meetLink, calendarHtmlLink };
};

export const getGoogleAuthUrl = async (req, res) => {
  try {
    ensureGoogleConfig();
    const { returnTo = "", demoId = "" } = req.query || {};
    const authUrl = getAuthUrlForUser(req.user._id, { returnTo, demoId });
    return res.status(200).json({ authUrl });
  } catch (error) {
    console.error("Error generating Google auth URL:", error);
    return res.status(500).json({ message: "Google auth not configured" });
  }
};

export const googleOAuthCallback = async (req, res) => {
  try {
    ensureGoogleConfig();
    const { code, state } = req.query;
    if (!code || !state) {
      return res.status(400).send("Missing code or state");
    }

    const payload = jwt.verify(state, SESSION_SECRET);
    const userId = payload.sub;

    const oauth2Client = createOAuthClient();
    const { tokens } = await oauth2Client.getToken(code);
    const existingUser = await User.findById(userId).select("+googleAuth.refreshToken");

    await User.findByIdAndUpdate(userId, {
      $set: {
        "googleAuth.accessToken": tokens.access_token || "",
        "googleAuth.refreshToken": tokens.refresh_token || existingUser?.googleAuth?.refreshToken || "",
        "googleAuth.scope": tokens.scope || "",
        "googleAuth.tokenType": tokens.token_type || "",
        "googleAuth.expiryDate": tokens.expiry_date || 0,
      },
    });

    const redirectUrl = buildRedirectUrl(payload.returnTo, payload.demoId);
    return res.redirect(redirectUrl);
  } catch (error) {
    console.error("Google OAuth callback failed:", error);
    return res.status(500).send("Google OAuth failed");
  }
};

export const scheduleDemoWithGoogle = async (req, res) => {
  try {
    ensureGoogleConfig();
    const userId = req.user._id;
    const { returnTo = "" } = req.body || {};

    const {
      clientName,
      companyName,
      phone = "",
      email = "",
      productDemoed = "",
      demoDate,
      demoTime = "",
      demoDuration = "",
      salesPerson = "",
      requirementNotes = "",
    } = req.body;

    if (!clientName || !companyName || !demoDate) {
      return res.status(400).json({ message: "clientName, companyName, and demoDate are required" });
    }

    const minutes = parseDurationMinutes(demoDuration);
    const dateTime = buildDateTime(demoDate, demoTime, minutes);
    if (!dateTime.start || !dateTime.end) {
      return res.status(400).json({ message: "Invalid demo date/time" });
    }

    const demo = await Demo.create({
      id: buildDemoId(),
      clientName: sanitizeString(clientName),
      companyName: sanitizeString(companyName),
      phone: sanitizeString(phone),
      email: sanitizeString(email),
      productDemoed: sanitizeString(productDemoed),
      demoDate: sanitizeString(demoDate),
      demoTime: sanitizeString(demoTime),
      demoMode: "Online",
      demoDuration: sanitizeString(demoDuration),
      salesPerson: sanitizeString(salesPerson),
      requirementNotes: sanitizeString(requirementNotes),
      status: "Scheduled",
    });

    const authState = await getAuthorizedOAuthClient(userId, { returnTo, demoId: demo.id });
    if (authState.errorResponse) {
      return res
        .status(authState.errorResponse.status)
        .json({ ...authState.errorResponse.body, demo });
    }

    const calendar = google.calendar({ version: "v3", auth: authState.oauth2Client });
    const eventResult = await createGoogleMeetEventForDemo(calendar, demo);

    return res.status(201).json({
      demo: eventResult.demo,
      meetLink: eventResult.meetLink,
      calendarHtmlLink: eventResult.calendarHtmlLink,
    });
  } catch (error) {
    console.error("Error scheduling demo with Google:", error);
    return res.status(500).json({ message: "Failed to schedule demo with Google" });
  }
};

export const syncDemoWithGoogle = async (req, res) => {
  try {
    ensureGoogleConfig();
    const userId = req.user._id;
    const { returnTo = "" } = req.query || {};
    const authState = await getAuthorizedOAuthClient(userId, { returnTo, demoId: req.params.id });
    if (authState.errorResponse) {
      return res.status(authState.errorResponse.status).json(authState.errorResponse.body);
    }

    const { id } = req.params;
    const demo = await Demo.findOne({ id });
    if (!demo) {
      return res.status(404).json({ message: "Demo not found" });
    }

    const calendar = google.calendar({ version: "v3", auth: authState.oauth2Client });

    if (demo.calendarEventId) {
      try {
        const response = await calendar.events.get({
          calendarId,
          eventId: demo.calendarEventId,
          conferenceDataVersion: 1,
        });
        const event = response.data;
        const eventDateTime = extractEventDateTime(event);
        demo.demoDate = eventDateTime.demoDate || demo.demoDate;
        demo.demoTime = eventDateTime.demoTime;
        demo.meetingLink = pickMeetLink(event) || demo.meetingLink;
        demo.calendarHtmlLink = sanitizeString(event.htmlLink) || demo.calendarHtmlLink;
        await demo.save();
        return res.status(200).json({
          demo,
          meetLink: demo.meetingLink || "",
          calendarHtmlLink: demo.calendarHtmlLink || "",
        });
      } catch (error) {
        if (!isReconnectableGoogleError(error)) {
          console.error("Google Calendar event fetch failed:", error);
        }
      }
    }

    const dayStart = new Date(`${demo.demoDate}T00:00:00`);
    dayStart.setDate(dayStart.getDate() - 7);
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 14);

    let events;
    try {
      events = await calendar.events.list({
        calendarId,
        q: demo.id,
        timeMin: dayStart.toISOString(),
        timeMax: dayEnd.toISOString(),
        maxResults: 10,
        singleEvents: true,
        orderBy: "startTime",
      });
    } catch (error) {
      if (isReconnectableGoogleError(error)) {
        const authUrl = getAuthUrlForUser(userId);
        return res.status(401).json({ message: "Reconnect Google account", authUrl });
      }
      throw error;
    }

    const items = events.data.items || [];
    const matchedEvent = findMatchingEvent(items, demo);
    if (matchedEvent) {
      const eventDateTime = extractEventDateTime(matchedEvent);
      demo.demoDate = eventDateTime.demoDate || demo.demoDate;
      demo.demoTime = eventDateTime.demoTime;
      demo.meetingLink = pickMeetLink(matchedEvent);
      demo.calendarEventId = sanitizeString(matchedEvent.id);
      demo.calendarHtmlLink = sanitizeString(matchedEvent.htmlLink);
      await demo.save();

      return res.status(200).json({
        demo,
        meetLink: demo.meetingLink || "",
        calendarHtmlLink: demo.calendarHtmlLink || "",
      });
    }

    const eventResult = await createGoogleMeetEventForDemo(calendar, demo);
    return res.status(200).json({
      demo: eventResult.demo,
      meetLink: eventResult.meetLink,
      calendarHtmlLink: eventResult.calendarHtmlLink,
    });
  } catch (error) {
    console.error("Error syncing demo with Google:", error);
    return res.status(500).json({ message: "Failed to sync demo with Google" });
  }
};
