import { Room } from "@/components/providers/Room";
import { StageSection } from "@/components/providers/StageSection";
import { Magnetic } from "@/components/ui/Magnetic";
import { person } from "@/lib/content";

const link = "inline-block py-2 text-xl font-semibold underline decoration-2 underline-offset-[6px] sm:text-2xl";

export function Contact() {
  return (
    <StageSection index={3} id="contact">
      <Room theme="white" tiles className="flex min-h-svh flex-col justify-end px-5 pb-12 sm:px-10 lg:justify-center">
      <h2 className="display text-[clamp(2.8rem,8vw,8.5rem)]">Get in<br />touch</h2>
      <div className="mt-8 flex flex-col items-start gap-1">
        <Magnetic><a data-cursor="magnet" className={link} href={`mailto:${person.email}`}>{person.email}</a></Magnetic>
        <Magnetic><a data-cursor="magnet" className={link} href={person.github}>GitHub: Namish-bot</a></Magnetic>
      </div>
      <p className="mt-6 text-lg">{person.location}</p>
      </Room>
    </StageSection>
  );
}
