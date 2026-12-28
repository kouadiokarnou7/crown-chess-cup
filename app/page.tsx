import { SiteShell } from "@/components/SiteShell";
import { HeroSection } from "@/components/HeroSection";
import { PrizesSection } from "@/components/PrizesSection";

export default function HomePage() {
  return (
    <SiteShell>
      <HeroSection />
      <PrizesSection />
    </SiteShell>
  );
}
