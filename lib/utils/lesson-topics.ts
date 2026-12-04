import type { TopicItem, TopicsByTerm } from "@/lib/types/lessons";

export function toNumericWeek(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const match = value.match(/\d+/);
    return match ? Number(match[0]) : Number.MAX_SAFE_INTEGER;
  }
  return Number.MAX_SAFE_INTEGER;
}

export function sortTopicsArray(items: TopicItem[]): TopicItem[] {
  return [...items].sort((a, b) => {
    const weekDifference = toNumericWeek(a?.week) - toNumericWeek(b?.week);
    if (weekDifference !== 0) return weekDifference;
    return Number(a?.order_index ?? 0) - Number(b?.order_index ?? 0);
  });
}

export function sortTopicsByWeek<T extends { content?: { topics?: any } }>(
  data: T,
): T {
  const topics = data?.content?.topics;
  if (!topics || typeof topics !== "object") return data;

  const sortedTopics = Object.fromEntries(
    Object.entries(topics).map(([term, items]) => {
      if (!Array.isArray(items)) return [term, items];
      return [term, sortTopicsArray(items as TopicItem[])];
    }),
  );

  return {
    ...data,
    content: {
      ...data.content,
      topics: sortedTopics,
    },
  };
}

export function findTopicTermContext(
  topicsByTerm: TopicsByTerm | null | undefined,
  topicSlug: string,
): { termTopics: TopicItem[]; topicIndex: number } | null {
  if (!topicsByTerm) return null;

  const terms: Array<keyof TopicsByTerm> = [
    "first_term",
    "second_term",
    "third_term",
  ];

  for (const term of terms) {
    const rawItems = topicsByTerm[term];
    if (!Array.isArray(rawItems) || rawItems.length === 0) continue;
    const sorted = sortTopicsArray(rawItems);
    const idx = sorted.findIndex((t) => t.slug === topicSlug);
    if (idx !== -1) {
      return { termTopics: sorted, topicIndex: idx };
    }
  }

  return null;
}
