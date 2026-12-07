"use client";

import { RouteGuard } from "@/components/RouteGuard";
import { LabsPage } from "@/pages/LabsPage";

export default function Page() {
  return (
    <RouteGuard roles={["super_admin", "lab_incharge"]}>
      <LabsPage />
    </RouteGuard>
  );
}
