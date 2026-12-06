"use client";

import * as React from "react";
import { useTheme } from "next-themes";

import { ListCard } from "@/components/mobile/ui";
import { Overline, SelectionRow, SettingsSubpage } from "../_lib/settings-ui";

const THEMES = [
  { value: "system", title: "System", subtitle: "Follow your phone" },
  { value: "dark", title: "Dark", subtitle: "Deep, low-glare surfaces" },
  { value: "light", title: "Light", subtitle: "Bright surfaces" },
] as const;

// Figma "Settings · Appearance" (66:12026 dark / 67:14934 light). Theme is
// next-themes (stored per device); this is where users switch it.
export default function SettingsAppearancePage() {
  const { theme, setTheme } = useTheme();
  // next-themes only knows the stored theme after mount.
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const current = mounted ? (theme ?? "system") : null;

  return (
    <SettingsSubpage title="Appearance" description="Choose how Wealthline looks on this device.">
      <Overline>Theme</Overline>
      <ListCard>
        <div role="radiogroup" aria-label="Theme" className="flex flex-col">
          {THEMES.map((t) => (
            <SelectionRow
              key={t.value}
              title={t.title}
              subtitle={t.subtitle}
              selected={current === t.value}
              onSelect={() => setTheme(t.value)}
            />
          ))}
        </div>
      </ListCard>
    </SettingsSubpage>
  );
}
