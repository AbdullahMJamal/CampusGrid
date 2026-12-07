"use client";

import { RouteGuard } from "@/components/RouteGuard";
import { BandwidthPage } from "@/pages/BandwidthPage";

export default function Page() {
  return (
    <RouteGuard roles={["super_admin", "lab_incharge"]}>
      <BandwidthPage />
    </RouteGuard>
  );
}
