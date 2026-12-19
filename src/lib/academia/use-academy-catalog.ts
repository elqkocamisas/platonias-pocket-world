import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { publicContentQuery } from "@/lib/content.functions";

import { ACADEMY_CATALOG, buildTeachingCatalog } from "./catalog";

export function useAcademyCatalog() {
  const { data } = useQuery(publicContentQuery);

  return useMemo(() => {
    if (data?.disciplines.length) {
      return buildTeachingCatalog(data.disciplines, data.questions);
    }
    return ACADEMY_CATALOG;
  }, [data]);
}
