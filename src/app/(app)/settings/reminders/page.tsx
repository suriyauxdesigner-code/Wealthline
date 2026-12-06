"use client";

import * as React from "react";
import {
  BellIcon,
  CalendarBlankIcon,
  CaretDownIcon,
  ChartPieIcon,
  LightningIcon,
  ReceiptIcon,
  TargetIcon,
} from "@phosphor-icons/react";

import { CategoryIcon, ListCard, ListRow, Toggle, fieldBoxClass, type IconComponent, type Tone } from "@/components/mobile/ui";
import { SettingsField, SettingsSubpage, useLocalPref } from "../_lib/settings-ui";

const REMINDERS: { key: string; title: string; subtitle: string; icon: IconComponent; tone: Tone }[] = [
  { key: "bills", title: "Bill & EMI due dates", subtitle: "2 days before", icon: ReceiptIcon, tone: "teal" },
  { key: "budgets", title: "Budget alerts", subtitle: "At 80% and 100%", icon: ChartPieIcon, tone: "violet" },
  { key: "weekly", title: "Weekly summary", subtitle: "Sunday · 9:00 AM", icon: CalendarBlankIcon, tone: "blue" },
  { key: "large", title: "Large transactions", subtitle: "Over ₹10,000", icon: LightningIcon, tone: "amber" },
  { key: "goals", title: "Goal milestones", subtitle: "Every 25%", icon: TargetIcon, tone: "green" },
];

const QUIET_HOURS = [
  { value: "22-07", label: "10:00 PM – 7:00 AM" },
  { value: "23-07", label: "11:00 PM – 7:00 AM" },
  { value: "21-08", label: "9:00 PM – 8:00 AM" },
  { value: "off", label: "Off" },
];

function ReminderRow({ prefKey, title, subtitle, icon, tone }: { prefKey: string; title: string; subtitle: string; icon: IconComponent; tone: Tone }) {
  const [on, setOn] = useLocalPref<boolean>(`reminder.${prefKey}`, true);
  return (
    <ListRow
      leading={<CategoryIcon icon={icon} tone={tone} />}
      title={title}
      subtitle={subtitle}
      trailing={<Toggle checked={on} onCheckedChange={setOn} label={title} />}
    />
  );
}

// Figma "Settings · Reminders" (66:12340 dark / 67:14990 light). There's no
// notification backend yet, so these are device-local preferences.
export default function SettingsRemindersPage() {
  const [quiet, setQuiet] = useLocalPref<string>("reminder.quietHours", "22-07");

  return (
    <SettingsSubpage title="Reminders" description="Choose what Wealthline nudges you about.">
      <ListCard>
        {REMINDERS.map((r) => (
          <ReminderRow key={r.key} prefKey={r.key} title={r.title} subtitle={r.subtitle} icon={r.icon} tone={r.tone} />
        ))}
      </ListCard>

      <SettingsField label="Quiet hours" helper="Reminder preferences are saved on this device.">
        {(id) => (
          <div className={fieldBoxClass}>
            <BellIcon className="size-5 shrink-0 text-wl-fg" weight="fill" />
            <select
              id={id}
              value={quiet}
              onChange={(e) => setQuiet(e.target.value)}
              className="h-full min-w-0 flex-1 appearance-none bg-transparent text-wl-fg outline-none"
            >
              {QUIET_HOURS.map((q) => (
                <option key={q.value} value={q.value}>
                  {q.label}
                </option>
              ))}
            </select>
            <CaretDownIcon className="pointer-events-none size-5 shrink-0 text-wl-fg" weight="bold" />
          </div>
        )}
      </SettingsField>
    </SettingsSubpage>
  );
}
