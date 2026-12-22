import { About } from "@/components/sections/About";
import { Competitions } from "@/components/sections/Competitions";
import { Contact } from "@/components/sections/Contact";
import { Hero } from "@/components/sections/Hero";
import { Projects } from "@/components/sections/Projects";
import { Skills } from "@/components/sections/Skills";

export default function Page() {
  return (
    <main className="relative z-10">
      <Hero />
      <About />
      <Projects />
      <Skills />
      <Competitions />
      <Contact />
    </main>
  );
}
