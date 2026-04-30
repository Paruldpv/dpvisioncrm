import { Demo } from "../types";

export interface ReminderEntry {
  key: string;
  demoId: string;
  kind: "demo" | "follow-up";
  clientName: string;
  companyName: string;
  scheduledAt: Date;
  triggerAt: Date;
  minutesBefore: number;
  label: string;
  title: string;
}

const pad = (value: number) => String(value).padStart(2, "0");

export const toLocalIsoDate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const parseScheduledDateTime = (date?: string, time?: string) => {
  if (!date || !time || !/^\d{2}:\d{2}$/.test(time)) return null;
  const value = new Date(`${date}T${time}:00`);
  return Number.isNaN(value.getTime()) ? null : value;
};

const formatTime = (date: Date) =>
  date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });

export const getTodayDemoCount = (demos: Demo[], now = new Date()) => {
  const today = toLocalIsoDate(now);
  return demos.filter((demo) => demo.demoDate === today).length;
};

export const getTodayFollowUpCount = (demos: Demo[], now = new Date()) => {
  const today = toLocalIsoDate(now);
  return demos.filter((demo) => demo.nextFollowUpDate === today).length;
};

export const buildReminderEntries = (demos: Demo[]) => {
  const reminders: ReminderEntry[] = [];

  demos.forEach((demo) => {
    const demoStart = parseScheduledDateTime(demo.demoDate, demo.demoTime);
    if (demoStart) {
      if (demo.reminderOffsets?.hourBefore ?? true) {
        reminders.push({
          key: `${demo.id}:demo:60:${demo.demoDate}:${demo.demoTime || "09:00"}`,
          demoId: demo.id,
          kind: "demo",
          clientName: demo.clientName,
          companyName: demo.companyName,
          scheduledAt: demoStart,
          triggerAt: new Date(demoStart.getTime() - 60 * 60 * 1000),
          minutesBefore: 60,
          label: "1 hour before demo",
          title: `Demo with ${demo.clientName} starts in 1 hour`,
        });
      }

      if (demo.reminderOffsets?.demoTenMinutesBefore ?? true) {
        reminders.push({
          key: `${demo.id}:demo:10:${demo.demoDate}:${demo.demoTime || "09:00"}`,
          demoId: demo.id,
          kind: "demo",
          clientName: demo.clientName,
          companyName: demo.companyName,
          scheduledAt: demoStart,
          triggerAt: new Date(demoStart.getTime() - 10 * 60 * 1000),
          minutesBefore: 10,
          label: "10 minutes before demo",
          title: `Demo with ${demo.clientName} starts in 10 minutes`,
        });
      }
    }

    const followUpStart = parseScheduledDateTime(demo.nextFollowUpDate, demo.nextFollowUpTime);
    if (followUpStart) {
      if (demo.reminderOffsets?.followUpThirtyMinutesBefore ?? true) {
        reminders.push({
          key: `${demo.id}:follow-up:30:${demo.nextFollowUpDate}:${demo.nextFollowUpTime || "09:00"}`,
          demoId: demo.id,
          kind: "follow-up",
          clientName: demo.clientName,
          companyName: demo.companyName,
          scheduledAt: followUpStart,
          triggerAt: new Date(followUpStart.getTime() - 30 * 60 * 1000),
          minutesBefore: 30,
          label: "30 minutes before follow-up",
          title: `Follow-up with ${demo.clientName} starts in 30 minutes`,
        });
      }

      if (demo.reminderOffsets?.followUpFiveMinutesBefore ?? true) {
        reminders.push({
          key: `${demo.id}:follow-up:5:${demo.nextFollowUpDate}:${demo.nextFollowUpTime || "09:00"}`,
          demoId: demo.id,
          kind: "follow-up",
          clientName: demo.clientName,
          companyName: demo.companyName,
          scheduledAt: followUpStart,
          triggerAt: new Date(followUpStart.getTime() - 5 * 60 * 1000),
          minutesBefore: 5,
          label: "5 minutes before follow-up",
          title: `Follow-up with ${demo.clientName} starts in 5 minutes`,
        });
      }
    }
  });

  return reminders.sort((left, right) => left.scheduledAt.getTime() - right.scheduledAt.getTime());
};

export const getUpcomingAgenda = (demos: Demo[], now = new Date(), limit = 6) =>
  buildReminderEntries(demos)
    .filter((entry) => entry.scheduledAt.getTime() >= now.getTime())
    .slice(0, limit)
    .map((entry) => ({
      ...entry,
      scheduledLabel: `${toLocalIsoDate(entry.scheduledAt)} at ${formatTime(entry.scheduledAt)}`,
    }));
