"use client";

import { type ReactNode, useMemo } from "react";
import { useScrollReveal } from "@/hooks/useScrollReveal";

type TextRevealProps = {
  children: string;
  as?: "h1" | "h2" | "h3" | "p" | "span";
  mode?: "word" | "char";
  staggerMs?: number;
  className?: string;
};

export function TextReveal({
  children,
  as: Tag = "span",
  mode = "word",
  staggerMs,
  className = "",
}: TextRevealProps) {
  const { ref, isVisible } = useScrollReveal();

  const delay = staggerMs ?? (mode === "word" ? 60 : 30);

  const fragments = useMemo(() => {
    if (mode === "char") {
      return children.split("").map((char, i) => ({ text: char, index: i }));
    }
    // word mode: split by spaces, keep spaces as separate fragments
    const words = children.split(/(\s+)/);
    return words.map((word, i) => ({ text: word, index: i }));
  }, [children, mode]);

  return (
    <Tag
      ref={ref as React.Ref<HTMLHeadingElement & HTMLParagraphElement & HTMLSpanElement>}
      className={`${isVisible ? "text-reveal-visible" : ""} ${className}`.trim()}
    >
      {fragments.map(({ text, index }) => {
        // Whitespace-only fragments render as plain space
        if (/^\s+$/.test(text)) {
          return " ";
        }

        return (
          <span key={index} className="text-reveal-word">
            <span
              className="text-reveal-inner"
              style={{ transitionDelay: `${index * delay}ms` }}
            >
              {text}
            </span>
          </span>
        );
      })}
    </Tag>
  );
}
