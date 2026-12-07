import type { Role } from "@/types";

export interface GuideStep {
  title: string;
  body: string;
  route?: string;
}

export function guideStepsFor(role: Role): GuideStep[] {
  if (role === "super_admin") {
    return [
      { title: "Welcome to Command Center", body: "These cards are simulated campus metrics. Nothing here changes a real access point.", route: "/" },
      { title: "Smart Campus", body: "Open Smart Campus to pick a lab building, then enter the 3D laboratory view.", route: "/campus" },
      { title: "Approvals desk", body: "Students register devices. You approve temporary internet access and start a simulated session.", route: "/approvals" },
      { title: "Event Mode", body: "Create a hackathon event, share the join link, and approve participants in bulk.", route: "/events" },
      { title: "Security & people", body: "Review alerts in Security, manage staff under People, and restart this tutorial in Settings anytime.", route: "/security" },
    ];
  }
  if (role === "lab_incharge") {
    return [
      { title: "Your lab desk", body: "Command Center is scoped to the laboratories assigned to you.", route: "/" },
      { title: "Approve devices", body: "Open Approvals to grant temporary internet access for students in your labs.", route: "/approvals" },
      { title: "Run an event", body: "Event Mode is for hackathons and workshops — create one, then monitor participants.", route: "/events" },
      { title: "Watch the lab", body: "Use Smart Campus and Monitoring to see simulated AP health for your rooms.", route: "/campus" },
      { title: "You are set", body: "Turn the tutorial off or restart it from Settings whenever you need a refresher.", route: "/settings" },
    ];
  }
  return [
    { title: "Welcome, student", body: "You are signed in. Next you will register a device so a lab incharge can approve internet access.", route: "/" },
    { title: "Register a device", body: "Open Device Registry, add your laptop or phone, and submit a MAC address for approval.", route: "/devices" },
    { title: "Track approval", body: "After staff approve you, your session and expiry appear on Command Center.", route: "/" },
    { title: "Join events", body: "During hackathons, open Events or scan a QR join link to get on the participant list.", route: "/events" },
    { title: "Need the tour again?", body: "Enable Interactive tutorial in Settings if you want these tips next time you sign in.", route: "/settings" },
  ];
}
