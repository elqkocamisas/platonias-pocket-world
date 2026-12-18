import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/semantics")({
  beforeLoad: () => {
    throw redirect({ to: "/sources" });
  },
});
