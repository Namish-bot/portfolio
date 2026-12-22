"use client";

import { useState } from "react";
import { Room } from "@/components/providers/Room";
import { ModelSlot } from "@/components/ui/ModelSlot";
import { competitions } from "@/lib/content";
import { play } from "@/lib/play";

export function Competitions() {
  const [chosen, setChosen] = useState(play.medal);
  const pick = (i: number) => {
    play.medal = i;
    play.medalHits++;
    setChosen(i);
  };

  return (
    <section id="competitions">
      <Room theme="olive" className="flex min-h-svh flex-col justify-center px-5 py-16 sm:px-10">
        <h2 className="display text-[clamp(2.4rem,6.4vw,6.8rem)]">Competitions</h2>
        <ModelSlot id="medals" label="Three medals hanging from a rail" className="my-4 h-[42svh] lg:h-[54svh]" />
        <div className="grid gap-3 lg:grid-cols-3 lg:gap-6">
          {competitions.map((c, i) => (
            <button
              key={c.event}
              type="button"
              aria-pressed={i === chosen}
              onClick={() => pick(i)}
              className="flex flex-col items-start justify-start border-t-4 border-accent/40 pt-4 text-left transition-colors duration-300 aria-pressed:border-accent"
            >
              <span className="block text-3xl font-extrabold tracking-tight">{c.place}</span>
              <span className="mt-1 block text-lg font-semibold">{c.event}, {c.year}</span>
              <span className={`mt-1 block leading-snug transition-opacity duration-300 ${i === chosen ? "" : "lg:opacity-0"}`}>
                {c.detail}
              </span>
            </button>
          ))}
        </div>
      </Room>
    </section>
  );
}
