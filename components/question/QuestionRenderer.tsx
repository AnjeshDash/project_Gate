"use client";
import { useEffect, useRef } from "react";
import { cn } from "@/components/ui";

interface QuestionRendererProps {
  content: string;
  className?: string;
}

function renderMath(element: HTMLElement) {
  if (typeof window === "undefined") return;
  // Dynamic import katex
  import("katex").then((katex) => {
    import("katex/dist/katex.min.css");
    // Replace $$ ... $$ (display math)
    const displayMathRegex = /\$\$([\s\S]*?)\$\$/g;
    const inlineMathRegex = /\$((?:[^$]|\\\$)*?)\$/g;

    let html = element.innerHTML;

    // Escape already-rendered HTML
    const tempDiv = document.createElement("div");
    tempDiv.textContent = element.textContent || "";
    const text = element.dataset.rawContent || element.textContent || "";

    // Re-render from raw content
    let rendered = text;

    // Handle display math
    rendered = rendered.replace(displayMathRegex, (_, math) => {
      try {
        return `<span class="block my-3 overflow-x-auto">${katex.default.renderToString(math.trim(), { displayMode: true, throwOnError: false })}</span>`;
      } catch {
        return `<span class="text-red-400">[Math Error: ${math}]</span>`;
      }
    });

    // Handle inline math
    rendered = rendered.replace(inlineMathRegex, (_, math) => {
      try {
        return katex.default.renderToString(math.trim(), { displayMode: false, throwOnError: false });
      } catch {
        return `<span class="text-red-400">[Math Error: ${math}]</span>`;
      }
    });

    // Handle code blocks
    rendered = rendered.replace(/```(\w+)?\n([\s\S]*?)```/g, (_, lang, code) =>
      `<pre class="bg-gray-900 border border-gray-700 rounded p-3 my-2 overflow-x-auto text-sm font-mono text-green-300"><code>${code.trim()}</code></pre>`
    );

    // Handle inline code
    rendered = rendered.replace(/`([^`]+)`/g, '<code class="bg-gray-900 px-1.5 py-0.5 rounded text-sm font-mono text-emerald-300">$1</code>');

    // Handle bold
    rendered = rendered.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");

    // Handle newlines
    rendered = rendered.replace(/\n/g, "<br>");

    element.innerHTML = rendered;
  });
}

export function QuestionRenderer({ content, className }: QuestionRendererProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.dataset.rawContent = content;
      renderMath(ref.current);
    }
  }, [content]);

  return (
    <div
      ref={ref}
      className={cn("text-gray-100 leading-relaxed question-content", className)}
      data-raw-content={content}
    />
  );
}

export function OptionRenderer({ content, className }: QuestionRendererProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.dataset.rawContent = content;
      renderMath(ref.current as any);
    }
  }, [content]);

  return (
    <span
      ref={ref}
      className={cn("text-gray-200 leading-relaxed", className)}
      data-raw-content={content}
    />
  );
}
