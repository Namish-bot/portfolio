import { Room } from "@/components/providers/Room";
import { StageSection } from "@/components/providers/StageSection";
import { ModelSlot } from "@/components/ui/ModelSlot";
import { VelocityBend } from "@/components/ui/VelocityBend";
import { projects, type Project, type ProjectId } from "@/lib/content";
import { ProjectControls } from "./ProjectControls";

const describe: Record<ProjectId, string> = {
  prototrust: "3D model: a metal nut on an inspection stand under a camera, with a trust dial",
  trustrag: "3D model: a damaged bottle beside a shelf of parts, with a report rising from the desk",
  liad: "3D model: products on a conveyor passing a scanner, with a rack of memory cartridges",
  crowd: "3D model: people crossing a station platform, with a marked counting region",
  landing: "3D model: a laptop whose page blocks rearrange for each visitor",
  activity: "3D model: a jointed figure on a treadmill with a waist sensor and its signal",
};

function Feature({ project, flip }: { project: Project; flip: boolean }) {
  return (
    <Room theme={project.room}>
      <article className="grid min-h-svh items-center gap-x-[4vw] px-5 py-14 sm:px-10 lg:grid-cols-12 lg:py-20">
        <ModelSlot
          id={project.id}
          label={describe[project.id]}
          className={`h-[46svh] max-lg:-mx-3 lg:col-span-7 lg:h-[82svh] ${flip ? "lg:order-2" : ""}`}
        />
        <VelocityBend skew={2.5} className="lg:col-span-5">
          <h3 className="display text-[clamp(2.3rem,4.1vw,4.4rem)]">{project.name}</h3>
          <p className="mt-3 text-xl font-semibold">
            {project.subtitle}{project.year && `, ${project.year}`}
          </p>
          <p className="mt-4 max-w-[58ch] text-lg leading-snug">{project.summary}</p>

          <ProjectControls id={project.id} />

          {project.metrics.length > 0 && (
            <dl className="mt-8 grid gap-x-6 gap-y-4 sm:grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))]">
              {project.metrics.map((m) => (
                <div key={m.label} className="flex flex-col-reverse justify-end border-t-2 border-accent pt-3">
                  <dt className="mt-1 leading-snug">{m.label}</dt>
                  <dd className="whitespace-nowrap text-2xl font-extrabold tracking-tight">{m.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="mt-6">Built with {project.stack.join(", ")}</p>
          {project.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={project.image.src} alt={project.image.alt} loading="lazy" className="mt-6 w-full max-w-md" />
          )}
        </VelocityBend>
      </article>
    </Room>
  );
}

export function Projects() {
  return (
    <StageSection index={2} id="work">
      <Room theme="white" tiles className="flex min-h-[120svh] items-end px-5 pb-[14svh] sm:px-10 lg:items-center lg:pb-0">
        <VelocityBend skew={3} className="lg:max-w-[42%]">
          <h2 className="display text-[clamp(3rem,9vw,9.5rem)]">Work</h2>
          <p className="mt-5 max-w-[34ch] text-xl leading-snug">
            Six projects, each with a small working model. Drag a model to turn it, and use the buttons to run it.
          </p>
        </VelocityBend>
      </Room>
      {projects.map((p, i) => <Feature key={p.id} project={p} flip={i % 2 === 1} />)}
    </StageSection>
  );
}
