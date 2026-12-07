"use client";

import { RouteGuard } from "@/components/RouteGuard";
import { TopologyPage } from "@/pages/TopologyPage";

export default function Page() {
  return (
    <RouteGuard roles={["super_admin", "lab_incharge"]}>
      <TopologyPage />
    </RouteGuard>
  );
}
