import { useEffect } from 'react';
import { Hero } from '@/sections/Hero';
import { Services } from '@/sections/Services';
import { Gallery } from '@/sections/Gallery';
import { About } from '@/sections/About';
import { Care } from '@/sections/Care';
import { Contact } from '@/sections/Contact';

export function HomePage() {
  useEffect(() => {
    document.title = 'Danielle Oliveira | Nail Designer — Unhas em gel';
  }, []);
  return (
    <>
      <Hero />
      <Services />
      <Gallery />
      <About />
      <Care />
      <Contact />
    </>
  );
}
