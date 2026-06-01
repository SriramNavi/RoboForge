export function BackgroundDetails() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute left-[8%] top-[18%] h-1 w-1 rounded-full bg-primary/50 shadow-[0_0_22px_rgba(245,158,11,0.65)] particle-node" />
      <div className="particle-node particle-node-blue absolute right-[18%] top-[32%] h-1.5 w-1.5 rounded-full bg-sky-300/45 shadow-[0_0_20px_rgba(56,189,248,0.55)]" />
      <div className="particle-node absolute bottom-[22%] left-[28%] h-1 w-1 rounded-full bg-primary/40 shadow-[0_0_18px_rgba(245,158,11,0.55)]" />
      <div className="absolute left-[12%] top-[42%] h-px w-32 bg-gradient-to-r from-primary/0 via-primary/20 to-primary/0" />
      <div className="absolute right-[10%] top-[56%] h-28 w-px bg-gradient-to-b from-sky-300/0 via-sky-300/18 to-sky-300/0" />
    </div>
  );
}
