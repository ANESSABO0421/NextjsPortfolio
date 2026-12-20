import ParticleField from "@/components/home/particle-field";
import Hero from "@/components/home/hero";
import About from "@/components/home/about";
import Work from "@/components/home/work";
import Journey from "@/components/home/journey";
import Toolkit from "@/components/home/toolkit";
import Outro from "@/components/home/outro";
import Hud from "@/components/home/hud";

export default function Home() {
  return (
    <>
      <ParticleField />
      <main id="main" className="home">
        <Hero />
        <About />
        <Work />
        <Journey />
        <Toolkit />
        <Outro />
      </main>
      <Hud />
    </>
  );
}
