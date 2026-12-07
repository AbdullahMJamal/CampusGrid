"use client";

import { useEffect } from "react";
import { apiEnabled } from "@/lib/api";
import { useLabLink } from "@/data/store";

/** Restores a JWT session against the CampusGrid API after page reload. */
export function ApiSessionBoot() {
  const accessToken = useLabLink((state) => state.accessToken);
  const refreshCampus = useLabLink((state) => state.refreshCampus);

  useEffect(() => {
    if (!apiEnabled() || !accessToken) return;
    void refreshCampus();
  }, [accessToken, refreshCampus]);

  return null;
}
