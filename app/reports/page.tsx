"use client";

import { RouteGuard } from "@/components/RouteGuard";
import { ReportsPage } from "@/pages/ReportsPage";

export default function Page() {
  return (
    <RouteGuard roles={["super_admin", "lab_incharge"]}>
      <ReportsPage />
    </RouteGuard>
  );
}
