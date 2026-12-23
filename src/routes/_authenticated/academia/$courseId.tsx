import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/academia/$courseId")({
  component: CourseLayout,
});

function CourseLayout() {
  return <Outlet />;
}
