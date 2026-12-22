"use client";

import { useEffect, useRef, useState } from "react";
import { Choice } from "@/components/ui/Choice";
import type { ProjectId } from "@/lib/content";
import { play } from "@/lib/play";

const button = "border-2 border-accent bg-accent px-5 py-2.5 font-semibold text-on-accent disabled:bg-transparent disabled:text-ink";

/** Mirrors a choice into `play`, where the 3D model reads it. */
function usePlay<K extends "prototrust" | "landing" | "activity" | "liad" | "crowd">(key: K) {
  const [value, set] = useState<(typeof play)[K]>(play[key]);
  return [value, (v: (typeof play)[K]) => { (play as Record<K, (typeof play)[K]>)[key] = v; set(v); }] as const;
}

function ProtoTrust() {
  const [v, set] = usePlay("prototrust");
  return (
    <>
      <Choice label="What the camera sees" value={v} onChange={set} options={[
        { value: "good", label: "Good part" }, { value: "scratched", label: "Scratched part" }, { value: "blurred", label: "Blurred view" },
      ]} />
      <p aria-live="polite">{{
        good: "No defect found. Trust is high.",
        scratched: "Defect found. Trust is high.",
        blurred: "Not sure. Trust is low, so a person should check.",
      }[v]}</p>
    </>
  );
}

function TrustRag() {
  return (
    <>
      <button type="button" className={button} onClick={() => play.trustrag++}>Retrieve evidence</button>
      <p>The shelf finds parts that look like the damaged one, and the report cites them.</p>
    </>
  );
}

function Liad() {
  const [v, set] = usePlay("liad");
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={v >= 4} onClick={() => set(v + 1)}>
          {v >= 4 ? "All four products learned" : "Teach it a new product"}
        </button>
        {v > 1 && <button type="button" className="px-4 py-2.5 font-semibold underline underline-offset-4" onClick={() => set(1)}>Start over</button>}
      </div>
      <p aria-live="polite">
        {v === 1 ? "One product, one memory bank." : `${v} products, ${v} memory banks. The earlier ones are unchanged.`}
      </p>
    </>
  );
}

function Crowd() {
  const [v, set] = usePlay("crowd");
  const out = useRef<HTMLElement>(null);
  useEffect(() => {
    const timer = setInterval(() => {
      if (out.current) out.current.textContent = String(play.crowdInside);
    }, 200);
    return () => clearInterval(timer);
  }, []);
  return (
    <>
      <label className="block max-w-sm font-semibold">
        People on the platform: {v}
        <input type="range" min={20} max={220} step={10} value={v} onChange={(e) => set(Number(e.target.value))}
          data-lenis-prevent className="mt-2 block h-8 w-full accent-accent" />
      </label>
      <p><strong ref={out} className="text-2xl tabular-nums">0</strong> inside the marked region right now</p>
    </>
  );
}

function Landing() {
  const [v, set] = usePlay("landing");
  return (
    <>
      <Choice label="Who is visiting" value={v} onChange={set} options={[
        { value: "new", label: "New visitor" }, { value: "bargain", label: "Bargain hunter" }, { value: "returning", label: "Returning shopper" },
      ]} />
      <p aria-live="polite">{{
        new: "Nothing known yet, so everything gets an equal share.",
        bargain: "The best offer takes over the page.",
        returning: "The product they looked at before comes to the front.",
      }[v]}</p>
    </>
  );
}

function Activity() {
  const [v, set] = usePlay("activity");
  return (
    <>
      <Choice label="Activity" value={v} onChange={set} options={[
        { value: "stand", label: "Stand" }, { value: "walk", label: "Walk" }, { value: "run", label: "Run" },
      ]} />
      <p>The ribbon is the waist sensor&apos;s signal. Each activity leaves its own shape.</p>
    </>
  );
}

const controls: Record<ProjectId, () => React.ReactNode> = {
  prototrust: ProtoTrust, trustrag: TrustRag, liad: Liad, crowd: Crowd, landing: Landing, activity: Activity,
};

/** The try-it panel for one project. */
export function ProjectControls({ id }: { id: ProjectId }) {
  const Panel = controls[id];
  return <div className="mt-6 space-y-3"><Panel /></div>;
}
