import About from "@/components/home/about";
import Contact from "@/components/home/contact";
import Experience from "@/components/home/experience";
import Hero from "@/components/home/hero";
import Showcase from "@/components/home/showcase";
import Skills from "@/components/home/skills";
import Footer from "@/components/layout/footer";

export default function Home() {
  return (
    <>
      <main id="main" tabIndex={-1}>
        <Hero />
        <About />
        <Showcase />
        <Experience />
        <Skills />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
