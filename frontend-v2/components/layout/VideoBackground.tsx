"use client";

/**
 * Fundalul site-ului: degrade verde-pădure atmosferic + (experiment) un video
 * cu pădurea DOAR pe ecranele-titlu din Overview.
 *
 * Videoul: `public/forest-bg.mp4` — varianta 720p (5,7 MB, H.264, fără audio,
 * loop 12,3 s) a stock-ului AdobeStock_1853440513. 720p, nu 1080p (17 MB):
 * sub fade-ul întunecat + vignetă diferența e invizibilă, iar pagina nu cară
 * 3× mai mulți bytes.
 *
 * Videoul stă într-un slot (`#bg-video-slot`) cu opacitate 0 implicit; motorul
 * scrollytelling-ului (useStoryEngine) îi scrie opacitatea = opacitatea
 * titlurilor-hero (hero + cele 2 tranziții), deci videoul se vede DOAR pe
 * ecranele-titlu și dispare în scenele cu grafice / pe celelalte pagini.
 * Degrade-ul rămâne mereu dedesubt.
 *
 * `prefers-reduced-motion` → nu redăm videoul (rămâne fundalul static).
 */
import * as React from "react";

const BG_VIDEO_SRC: string | null = "/forest-bg.mp4";
const BG_VIDEO_POSTER: string | undefined = undefined;

export function VideoBackground() {
  const [reduced, setReduced] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  React.useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);

  const showVideo = BG_VIDEO_SRC != null && !reduced;

  // `canplay` poate să fi tras ÎNAINTE de hidratare (video în cache) → onCanPlay
  // nu mai vine niciodată și opacity rămânea 0. Verificăm starea la montare.
  React.useEffect(() => {
    if (videoRef.current && videoRef.current.readyState >= 3) setReady(true);
  }, [showVideo]);

  return (
    <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden bg-background">
      {/* fundal de bază (și fallback dacă nu e video): pădure faded */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 90% at 50% -10%, oklch(0.30 0.05 165 / 0.9), transparent 60%)," +
            "radial-gradient(100% 80% at 82% 112%, oklch(0.26 0.045 158 / 0.7), transparent 55%)," +
            "linear-gradient(180deg, oklch(0.20 0.03 165), oklch(0.125 0.012 160))",
        }}
      />

      {showVideo && (
        <div id="bg-video-slot" className="absolute inset-0" style={{ opacity: 0 }}>
          <video
            ref={videoRef}
            className="absolute inset-0 h-full w-full object-cover"
            style={{ opacity: ready ? 1 : 0, transition: "opacity 900ms ease" }}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            poster={BG_VIDEO_POSTER}
            src={BG_VIDEO_SRC ?? undefined}
            onCanPlay={() => setReady(true)}
          />
        </div>
      )}

      {/* fade peste video, ca să nu afecteze lizibilitatea (UX) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, oklch(0.13 0.012 160 / 0.55), oklch(0.10 0.01 160 / 0.80))",
        }}
      />
      {/* vignette subtilă */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(135% 100% at 50% 38%, transparent 52%, oklch(0.07 0.006 160 / 0.72))",
        }}
      />
    </div>
  );
}
