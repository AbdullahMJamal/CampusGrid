"use client";

import { RouteGuard } from "@/components/RouteGuard";
import { EventsPage } from "@/pages/EventsPage";

export default function Page() {
  return (
    <RouteGuard>
      <EventsPage />
    </RouteGuard>
  );
}
