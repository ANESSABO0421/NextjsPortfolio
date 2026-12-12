import Hero from "@/components/sections/hero";
import About from "@/components/sections/about";
import Works from "@/components/sections/works";
import Experience from "@/components/sections/experience";
import Skills from "@/components/sections/skills";
import Contact from "@/components/sections/contact";

export default function Home() {
  return (
    <main id="main">
      <Hero />
      <About />
      <Works />
      <Experience />
      <Skills />
      <Contact />
    </main>
  );
}
