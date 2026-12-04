"use client";

import React from "react";

import { cn } from "@/lib/utils";
import {
  normalizeLineBreaks,
  parseLessonText,
  splitFigureCaption,
} from "@/lib/utils/lesson-text-parser";

interface StyledTextProps {
  text?: string | null;
  className?: string;
}

const COLOR_CLASSES: Record<string, string> = {
  blue: "text-blue-700 dark:text-blue-400",
  "dark-brown": "text-amber-800 dark:text-yellow-500",
  red: "text-red-700 dark:text-red-400",
};

export function StyledText({ text, className }: StyledTextProps) {
  if (!text) return null;
  const segments = parseLessonText(text);
  const isStandaloneCode = segments.length === 1 && Boolean(segments[0].code);

  return (
    <span className={cn("whitespace-pre-line", className)}>
      {segments.map((seg, i) => {
        if (seg.code) {
          const isBlock = isStandaloneCode || seg.text.includes("\n");
          return (
            <code
              key={i}
              className={cn(
                "overflow-x-auto whitespace-pre bg-slate-900 font-mono text-xs font-medium text-slate-50 shadow-sm dark:bg-slate-950 dark:text-slate-100 sm:text-sm",
                isBlock
                  ? "my-2 block w-full rounded-lg px-3.5 py-2.5 leading-relaxed"
                  : "my-0.5 inline-block max-w-full rounded px-2 py-0.5 align-middle",
              )}
            >
              {seg.text}
            </code>
          );
        }

        const cls = cn(
          seg.bold && seg.italic
            ? "font-bold italic"
            : seg.bold
              ? "font-bold"
              : seg.italic
                ? "italic"
                : undefined,
          seg.color ? COLOR_CLASSES[seg.color] : undefined,
        );
        if (!cls) return <React.Fragment key={i}>{seg.text}</React.Fragment>;
        return (
          <span key={i} className={cls}>
            {seg.text}
          </span>
        );
      })}
    </span>
  );
}

export function StyledReadText({ text, className }: StyledTextProps) {
  if (!text) return null;
  const normalized = normalizeLineBreaks(text);

  // If the text starts with "Read:", bold just those characters including colon
  if (/^Read:/i.test(normalized)) {
    const colonIdx = normalized.indexOf(":") + 1;
    const prefix = normalized.slice(0, colonIdx); // "Read:"
    const rest = normalized.slice(colonIdx); // " ..."
    return (
      <span className={className}>
        <strong className="font-bold">{prefix}</strong>
        <StyledText text={rest} />
      </span>
    );
  }

  return <StyledText text={normalized} className={className} />;
}

/**
 * Renders a concept description field.
 * If the text begins with an inline italic figure caption (*iFigure N: ...i/),
 * the caption is rendered on its own line (centered, legible size, italic) with the
 * body paragraph rendered separately beneath it — preventing the visual clash
 * where caption text runs flush into the following sentence.
 */
export function StyledDescriptionText({ text, className }: StyledTextProps) {
  if (!text) return null;
  const { caption, body } = splitFigureCaption(text);

  if (caption) {
    return (
      <div className="space-y-3">
        <p className="my-2.5 text-center text-sm font-semibold italic text-foreground/85 dark:text-slate-200 sm:text-base">
          <StyledText text={caption} />
        </p>
        {body.trim() && (
          <p
            className={cn(
              "whitespace-pre-line text-base leading-relaxed text-foreground sm:text-lg",
              className,
            )}
          >
            <StyledText text={body.trim()} />
          </p>
        )}
      </div>
    );
  }

  return (
    <p
      className={cn(
        "whitespace-pre-line text-base leading-relaxed text-foreground sm:text-lg",
        className,
      )}
    >
      <StyledText text={text} />
    </p>
  );
}
