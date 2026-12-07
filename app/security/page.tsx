"use client";

import { RouteGuard } from "@/components/RouteGuard";
import { SecurityPage } from "@/pages/SecurityPage";

export default function Page() {
  return (
    <RouteGuard roles={["super_admin", "lab_incharge"]}>
      <SecurityPage />
    </RouteGuard>
  );
}
