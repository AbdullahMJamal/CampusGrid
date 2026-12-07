"use client";

import { ApiSessionBoot } from "@/components/ApiSessionBoot";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ApiSessionBoot />
      {children}
    </>
  );
}
