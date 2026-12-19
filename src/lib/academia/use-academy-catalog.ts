import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { publicContentQuery } from "@/lib/content.functions";

import { ACADEMY_CATALOG, buildTeachingCatalog } from "./catalog";

export function useAcademyCatalog() {
  const { data } = useQuery(publicContentQuery);

  return useMemo(() => {
    if (data?.philosophies.length) {
      return buildTeachingCatalog(data.philosophies, data.questions);
    }
    return ACADEMY_CATALOG;
  }, [data]);
}
