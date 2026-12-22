"use client";

import { useEffect, useState } from "react";
import { Room } from "@/components/providers/Room";
import { ModelSlot } from "@/components/ui/ModelSlot";
import { alsoUsed, languages, tools, type Skill } from "@/lib/content";
import { logos } from "@/lib/logos";
import { play } from "@/lib/play";

const all = [...languages, ...tools];

export function Skills() {
  const [chosen, setChosen] = useState(play.key);
  const skill = all.find((k) => k.id === chosen)!;

  // The 3D keys report back here.
  useEffect(() => {
    const listen = (e: Event) => setChosen((e as CustomEvent<string>).detail);
    window.addEventListener("key-chosen", listen);
    return () => window.removeEventListener("key-chosen", listen);
  }, []);

  const pick = (id: string) => {
    play.key = id;
    setChosen(id);
  };

  const row = (title: string, items: Skill[]) => (
    <div>
      <h3 className="text-lg font-bold">{title}</h3>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.map((k) => (
          <button
            key={k.id}
            type="button"
            aria-pressed={k.id === chosen}
            onClick={() => pick(k.id)}
            onPointerEnter={(e) => e.pointerType === "mouse" && pick(k.id)}
            className="flex items-center gap-2 border-2 border-accent px-3.5 py-2.5 font-semibold transition-colors duration-200 aria-pressed:bg-accent aria-pressed:text-on-accent"
          >
            <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-current"><path d={logos[k.id]} /></svg>
            {k.name}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <section id="languages">
      <Room theme="white" className="flex min-h-svh flex-col justify-center px-5 py-16 sm:px-10">
        <div className="grid items-end gap-6 lg:grid-cols-2">
          <h2 className="display text-[clamp(2.6rem,6.4vw,6.8rem)]">Languages</h2>
          <div aria-live="polite" className="min-h-[5.5rem] lg:pb-2">
            <p className="text-3xl font-extrabold tracking-tight">{skill.name}</p>
            <p className="mt-1 text-lg">{skill.used ? `Used in ${skill.used}.` : "Press another key, or pick one below."}</p>
          </div>
        </div>
        <ModelSlot id="keys" label="3D keyboard with a key for each language and tool" className="my-4 h-[36svh] lg:h-[50svh]" />
        <div className="grid gap-6 lg:grid-cols-2">
          {row("Languages", languages)}
          {row("Tools", tools)}
        </div>
        <p className="mt-7 max-w-[85ch]">Also: {alsoUsed.join(", ")}</p>
      </Room>
    </section>
  );
}
