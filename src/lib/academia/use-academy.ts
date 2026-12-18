import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/lib/auth-context";

import {
  EMPTY_ACADEMY_STATE,
  enrollInCourse,
  evaluateLesson,
  recordLessonResult,
  resultFromEvaluation,
} from "./progress";
import {
  clearAcademyState,
  loadAcademyState,
  readLocalAcademyState,
  writeLocalAcademyState,
  writeRemoteAcademyState,
} from "./sync";
import type {
  AcademyCourse,
  AcademyLesson,
  AcademyState,
  LessonEvaluation,
  LessonResult,
} from "./types";

export type CompleteLessonOutput = {
  evaluation: LessonEvaluation;
  result: LessonResult;
  state: AcademyState;
};

export function useAcademy() {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const [state, setState] = useState<AcademyState>(EMPTY_ACADEMY_STATE);
  const [ready, setReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setState(EMPTY_ACADEMY_STATE);
      setReady(true);
      return;
    }

    let active = true;
    const local = readLocalAcademyState(userId);
    setState(local);
    setReady(false);
    setError(null);

    loadAcademyState(userId)
      .then(({ state: next }) => {
        if (!active) return;
        setState(next);
        setReady(true);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setState(local);
        setReady(true);
        setError(cause instanceof Error ? cause.message : "No se pudo sincronizar tu academia.");
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const persist = useCallback(
    (next: AcademyState) => {
      setState(next);
      if (userId) writeLocalAcademyState(userId, next);
      if (!userId) return;
      setSyncing(true);
      writeRemoteAcademyState(next)
        .then(() => setError(null))
        .catch((cause: unknown) => {
          setError(cause instanceof Error ? cause.message : "No se pudo guardar tu progreso.");
        })
        .finally(() => setSyncing(false));
    },
    [userId],
  );

  const enroll = useCallback(
    (courseId: string) => {
      const next = enrollInCourse(state, courseId);
      persist(next);
      return next;
    },
    [persist, state],
  );

  const completeLesson = useCallback(
    (
      course: AcademyCourse,
      lesson: AcademyLesson,
      answer: string,
      grounding?: { terms: readonly string[]; source?: string | undefined },
    ): CompleteLessonOutput => {
      const evaluation = evaluateLesson(lesson, answer, grounding);
      const result = resultFromEvaluation(evaluation, answer);
      const next = recordLessonResult(state, course.id, lesson.id, result);
      persist(next);
      return { evaluation, result, state: next };
    },
    [persist, state],
  );

  const reset = useCallback(async () => {
    setState(EMPTY_ACADEMY_STATE);
    setSyncing(true);
    try {
      if (userId) await clearAcademyState(userId);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo borrar el progreso.");
    } finally {
      setSyncing(false);
    }
  }, [userId]);

  return { state, ready, syncing, error, enroll, completeLesson, reset };
}
