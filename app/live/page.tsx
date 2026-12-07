"use client";

import { RouteGuard } from "@/components/RouteGuard";
import { LiveTrafficPage } from "@/pages/LiveTrafficPage";

export default function Page() {
  return (
    <RouteGuard roles={["super_admin", "lab_incharge"]}>
      <LiveTrafficPage />
    </RouteGuard>
  );
}
