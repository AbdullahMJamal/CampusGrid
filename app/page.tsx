"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";
import { useMe } from "@/data/store";
import { LandingPage } from "@/pages/LandingPage";

const AuthedHome = dynamic(
  () =>
    Promise.all([import("@/components/Shell"), import("@/pages/CommandPage")]).then(([shell, command]) => ({
      default: function AuthedHomeInner() {
        return (
          <shell.Shell>
            <command.CommandPage />
          </shell.Shell>
        );
      },
    })),
  {
    ssr: false,
    loading: () => (
      <div className="grid min-h-screen place-items-center bg-[var(--ink)] text-[var(--sage)]">
        Loading command desk…
      </div>
    ),
  },
);

function HomeInner() {
  const me = useMe();
  if (!me) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[var(--ink)]" />}>
        <LandingPage />
      </Suspense>
    );
  }
  return <AuthedHome />;
}

export default function HomePage() {
  return <HomeInner />;
}
