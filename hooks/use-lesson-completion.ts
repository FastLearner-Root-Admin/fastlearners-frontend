import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { getLessonCheck } from "@/lib/api/lessons";
import { TopicItem } from "@/lib/types/lessons";

export function useLessonCompletion(topics: TopicItem[]) {
  const [completionMap, setCompletionMap] = useState<Record<number, boolean>>(
    {},
  );
  const [loading, setLoading] = useState(false);
  const requestIdRef = useRef(0);

  const topicIdsKey = useMemo(
    () => topics.map((t) => t.id).join(","),
    [topics],
  );

  const load = useCallback(() => {
    const requestId = ++requestIdRef.current;

    if (!topics.length) {
      setCompletionMap({});
      setLoading(false);
      return;
    }

    setLoading(true);
    Promise.allSettled(
      topics.map((t) =>
        getLessonCheck(t.id).then((r) => ({
          id: t.id,
          done: Boolean(
            r?.content?.check?.is_completed ??
              r?.content?.is_completed ??
              false,
          ),
        })),
      ),
    ).then((results) => {
      if (requestId !== requestIdRef.current) return;

      const map: Record<number, boolean> = {};
      results.forEach((r) => {
        if (r.status === "fulfilled") {
          map[r.value.id] = r.value.done;
        }
      });
      setCompletionMap(map);
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicIdsKey]);

  useEffect(() => {
    load();
  }, [load]);

  return { completionMap, loading, refetch: load };
}
