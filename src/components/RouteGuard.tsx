"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Shell } from "@/components/Shell";
import { AccessDenied } from "@/components/ui";
import { useMe } from "@/data/store";
import type { Role } from "@/types";

export function RouteGuard({ roles, children }: { roles?: Role[]; children: React.ReactNode }) {
  const me = useMe();
  const router = useRouter();

  useEffect(() => {
    if (!me) router.replace("/login");
  }, [me, router]);

  if (!me) return null;
  if (roles && !roles.includes(me.role)) {
    return (
      <Shell>
        <AccessDenied />
      </Shell>
    );
  }
  return <Shell>{children}</Shell>;
}
