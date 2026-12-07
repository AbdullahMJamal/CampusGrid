"use client";

import { RouteGuard } from "@/components/RouteGuard";
import { EventDetailPage } from "@/pages/EventDetailPage";

export default function Page() {
  return (
    <RouteGuard>
      <EventDetailPage />
    </RouteGuard>
  );
}
