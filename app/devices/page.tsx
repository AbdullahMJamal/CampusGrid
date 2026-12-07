"use client";

import { RouteGuard } from "@/components/RouteGuard";
import { DevicesPage } from "@/pages/DevicesPage";

export default function Page() {
  return (
    <RouteGuard>
      <DevicesPage />
    </RouteGuard>
  );
}
