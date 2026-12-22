"use client";

import { useRef, type CSSProperties } from "react";
import { StageSection } from "@/components/providers/StageSection";
import { Magnetic } from "@/components/ui/Magnetic";
import { gsap, useGSAP } from "@/lib/gsap";
import { person } from "@/lib/content";

const headline = ["Namish C builds", "vision models that", "know their limits."];

const line = (i: number) => ({ "--i": i }) as CSSProperties;

export function Hero() {
  const ref = useRef<HTMLDivElement>(null);

  // On the way out the lines leave at different speeds, so the block shears apart.
  useGSAP(() => {
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
      gsap.utils.toArray<HTMLElement>(".line", ref.current).forEach((el, i) => {
        gsap.to(el, {
          x: (i + 1) * -34,
          y: (i - 1) * 26,
          ease: "none",
          scrollTrigger: { trigger: ref.current, start: "top top", end: "bottom top", scrub: true },
        });
      });
    });
  }, { scope: ref });

  return (
    <StageSection index={0} id="top">
      <div ref={ref} className="flex min-h-svh flex-col px-5 pb-10 sm:px-10">
        <header className="flex items-center justify-between py-6 font-semibold">
          <a href="#top" className="py-2">{person.name}</a>
          <nav className="flex gap-5 sm:gap-8">
            <a href="#about" className="py-2">About</a>
            <a href="#work" className="py-2">Work</a>
            <a href="#languages" className="py-2 max-md:hidden">Languages</a>
            <a href="#competitions" className="py-2 max-md:hidden">Competitions</a>
            <a href="#contact" className="py-2">Contact</a>
          </nav>
        </header>

        <div className="mt-auto lg:my-auto">
          <h1 className="display text-[7.5vw] sm:text-[clamp(2.4rem,4.7vw,5.4rem)]">
            {headline.map((text, i) => (
              <span key={text} className="line" style={line(i)}><span>{text}</span></span>
            ))}
          </h1>
          <p className="mt-8 text-lg sm:text-xl">
            <span className="line" style={line(4)}><span>{person.role}</span></span>
            <span className="line" style={line(5)}><span>{person.location}</span></span>
          </p>
          <div className="mt-8">
              <Magnetic>
                <a
                  href="#work"
                  data-cursor="magnet"
                  className="inline-block bg-accent px-6 py-3.5 text-lg font-semibold text-on-accent"
                >
                  See the work
                </a>
              </Magnetic>
          </div>
        </div>
      </div>
    </StageSection>
  );
}
