"use client";

import { RouteGuard } from "@/components/RouteGuard";
import { UsersPage } from "@/pages/UsersPage";

export default function Page() {
  return (
    <RouteGuard roles={["super_admin"]}>
      <UsersPage />
    </RouteGuard>
  );
}
