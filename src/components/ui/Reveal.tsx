"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
};

export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "hidden" | "visible">("idle");

  useEffect(() => {
    const el = ref.current;
    if (
      !el ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      el.getBoundingClientRect().top < window.innerHeight * 0.96
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setState("visible");
      },
      { threshold: 0.06, rootMargin: "0px 0px -24px 0px" },
    );

    const frame = requestAnimationFrame(() => {
      setState("hidden");
      observer.observe(el);
    });

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      data-reveal
      style={delay > 0 && state === "visible" ? { transitionDelay: `${delay}ms` } : undefined}
      className={cn(
        state !== "idle" &&
          "transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
        state === "hidden" && "translate-y-4 opacity-0",
        state === "visible" && "translate-y-0 opacity-100",
        className,
      )}
    >
      {children}
    </div>
  );
}
