export type AccessStage = "loading" | "guest" | "enroll" | "allow";

export function accessStage(input: {
  authLoading: boolean;
  hasSession: boolean;
  platformLoading: boolean;
  isAdmin: boolean;
  academyReady: boolean;
  hasEnrollment: boolean;
}): AccessStage {
  if (input.authLoading) return "loading";
  if (!input.hasSession) return "guest";
  if (input.platformLoading) return "loading";
  if (input.isAdmin) return "allow";
  if (!input.academyReady) return "loading";
  return input.hasEnrollment ? "allow" : "enroll";
}
