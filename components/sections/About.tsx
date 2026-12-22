import type { ReactNode } from "react";
import { Room } from "@/components/providers/Room";
import { StageSection } from "@/components/providers/StageSection";
import { VelocityBend } from "@/components/ui/VelocityBend";
import { education, publication } from "@/lib/content";

function Entry({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-t-2 border-accent py-6">
      <h3 className="text-xl font-bold">{title}</h3>
      <div className="mt-2 space-y-1 text-lg leading-snug">{children}</div>
    </div>
  );
}

export function About() {
  return (
    <StageSection index={1} id="about" className="pt-[58svh] lg:pt-[30svh]">
      <Room theme="white" tiles className="px-5 pb-24 max-lg:bg-ground max-lg:pt-10 sm:px-10 lg:w-1/2 lg:pb-[40svh] lg:pr-0">
        <VelocityBend skew={2}>
          <h2 className="display text-[clamp(2.1rem,4.2vw,4.4rem)]">
            Finding a defect is half the job. Knowing when to trust the finding is the other half.
          </h2>
        </VelocityBend>

        <div className="mt-14">
          <Entry title="Publication">
            <p>{publication.title}</p>
            <p>{publication.venue}. {publication.status}.</p>
          </Entry>
          <Entry title="Education">
            <p>{education.degree}</p>
            <p>{education.school}</p>
            <p>{education.years}</p>
          </Entry>
        </div>
      </Room>
    </StageSection>
  );
}
