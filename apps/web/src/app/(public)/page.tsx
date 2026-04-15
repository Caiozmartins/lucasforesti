"use client";

import { useEffect, useState } from "react";
import { HelmetZoomSection } from "@/components/feature/HelmetZoomSection";
import { HorizontalGallery } from "@/components/feature/HorizontalGallery";
import { HorizontalGalleryMobile } from "@/components/feature/HorizontalGalleryMobile";
import { SubheaderSection } from "@/components/feature/SubheaderSection";
import { useViewport } from "@/hooks/useViewport";

export default function HomePage() {
  const viewport = useViewport();
  // Tablet usa a galeria vertical: o GSAP ScrollTrigger pin do desktop tem
  // jitter em touch devices, e a versao vertical eh mais legivel em iPad.
  const useMobileGallery = viewport === "mobile" || viewport === "tablet";

  // Defer mounting either gallery variant until we know the viewport.
  // Otherwise the desktop <HorizontalGallery> would mount briefly on every
  // first paint, register GSAP ScrollTrigger pins (which wrap the element
  // with a pin-spacer div in the real DOM), and then get unmounted by React
  // when isMobile flips to true — at which point React looks for the node
  // in its previous parent and throws "removeChild ... not a child of this
  // node". Holding the slot empty until after first effect avoids the race.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <main className="page-shell">
      <HelmetZoomSection />
      {mounted ? (
        useMobileGallery ? <HorizontalGalleryMobile /> : <HorizontalGallery />
      ) : null}
      <SubheaderSection />
    </main>
  );
}
