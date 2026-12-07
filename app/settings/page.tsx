"use client";

import { RouteGuard } from "@/components/RouteGuard";
import { SettingsPage } from "@/pages/SettingsPage";

export default function Page() {
  return (
    <RouteGuard>
      <SettingsPage />
    </RouteGuard>
  );
}
