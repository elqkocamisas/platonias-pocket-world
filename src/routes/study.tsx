import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/study")({
  beforeLoad: () => {
    throw redirect({ to: "/dialogues" });
  },
});
