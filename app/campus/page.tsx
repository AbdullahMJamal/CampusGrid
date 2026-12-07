"use client";

import { RouteGuard } from "@/components/RouteGuard";
import { CampusPage } from "@/pages/CampusPage";

export default function Page() {
  return (
    <RouteGuard>
      <CampusPage />
    </RouteGuard>
  );
}
