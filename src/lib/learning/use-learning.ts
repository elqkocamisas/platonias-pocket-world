import { useEffect, useSyncExternalStore } from "react";

import {
  ensureLearningLoaded,
  getLearningServerSnapshot,
  getLearningSnapshot,
  subscribeLearning,
} from "./store";

export function useLearningState() {
  const state = useSyncExternalStore(
    subscribeLearning,
    getLearningSnapshot,
    getLearningServerSnapshot,
  );

  useEffect(() => {
    void ensureLearningLoaded();
  }, []);

  return state;
}
