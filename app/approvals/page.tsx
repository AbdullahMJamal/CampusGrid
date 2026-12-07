"use client";

import { RouteGuard } from "@/components/RouteGuard";
import { ApprovalsPage } from "@/pages/ApprovalsPage";

export default function Page() {
  return (
    <RouteGuard roles={["super_admin", "lab_incharge"]}>
      <ApprovalsPage />
    </RouteGuard>
  );
}
