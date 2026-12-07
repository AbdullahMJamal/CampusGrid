"use client";

import { RouteGuard } from "@/components/RouteGuard";
import { MonitoringPage } from "@/pages/MonitoringPage";

export default function Page() {
  return (
    <RouteGuard roles={["super_admin", "lab_incharge"]}>
      <MonitoringPage />
    </RouteGuard>
  );
}
