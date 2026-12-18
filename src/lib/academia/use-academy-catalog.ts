import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { publicContentQuery } from "@/lib/content.functions";

import { ACADEMY_COURSES, buildAcademyCourses } from "./catalog";

export function useAcademyCatalog() {
  const { data } = useQuery(publicContentQuery);

  return useMemo(() => {
    if (data?.philosophies.length) {
      return buildAcademyCourses(data.philosophies, data.questions);
    }
    return ACADEMY_COURSES;
  }, [data]);
}
