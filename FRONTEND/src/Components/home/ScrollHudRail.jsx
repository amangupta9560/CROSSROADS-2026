import { useEffect, useState } from 'react';

const CHAPTERS = [
  { id: 'hero', code: '01', label: 'FEST' },
  { id: 'arenas', code: '02', label: 'EVENTS' },
  { id: 'scale', code: '03', label: 'SCALE' },
  { id: 'vault', code: '04', label: 'PRIZES' },
  { id: 'guardians', code: '05', label: 'LEADERS' },
  { id: 'partners', code: '06', label: 'PARTNERS' },
  { id: 'faq', code: '07', label: 'FAQ' },
  { id: 'gateway', code: '08', label: 'REGISTER' },
];

export default function ScrollHudRail() {
  const [progress, setProgress] = useState(0);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(1, Math.max(0, window.scrollY / docHeight));
      setProgress(pct);

      const mid = window.scrollY + window.innerHeight * 0.4;
      let current = 0;
      for (let i = 0; i < CHAPTERS.length; i += 1) {
        const el = document.getElementById(CHAPTERS[i].id);
        if (el && el.offsetTop <= mid) {
          current = i;
        }
      }
      setActiveIdx(current);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const scrollToChapter = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const activeChapter = CHAPTERS[activeIdx] || CHAPTERS[0];

  return (
    <div className="contents">
      {/* Bottom Edge Progress Bar (All Viewports including Mobile) */}
      <div
        aria-hidden="true"
        className="fixed bottom-0 inset-x-0 h-[2px] bg-[#223668]/20 z-40 pointer-events-none xl:hidden"
      >
        <div
          className="h-full bg-gradient-to-r from-[#223668] via-[#c88c32] to-[#0077be] transition-[width] duration-100 ease-out"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>

      {/* Left-Edge Sunstone Section Progress Rail (Desktop xl+) */}
      <aside
        aria-label="Annual Fest Chapter Navigator"
        className="fixed left-3 sm:left-5 top-1/2 -translate-y-1/2 z-40 hidden xl:flex flex-col items-center gap-3 pointer-events-auto"
      >
        <div className="relative h-56 w-7 flex items-center justify-center">
          <div className="w-[2px] h-full bg-[#223668]/20 relative rounded-full">
            <div
              className="absolute top-0 left-0 w-full bg-gradient-to-b from-[#223668] to-[#c88c32] rounded-full"
              style={{ height: `${Math.round(progress * 100)}%` }}
            />
          </div>

          <div
            aria-hidden="true"
            className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 transition-[top] duration-100 ease-out"
            style={{ top: `${progress * 100}%` }}
          >
            <span className="w-[2px] h-3.5 bg-[#223668]" />
            <span className="w-2.5 h-[2px] bg-[#c88c32]" />
            <span className="w-[2px] h-3.5 bg-[#223668]" />
          </div>

          <div className="absolute inset-0 flex flex-col justify-between items-center py-0.5">
            {CHAPTERS.map((chap, idx) => {
              const isActive = idx === activeIdx;
              return (
                <button
                  key={chap.id}
                  type="button"
                  onClick={() => scrollToChapter(chap.id)}
                  title={`${chap.code} · ${chap.label}`}
                  aria-label={`Jump to ${chap.label}`}
                  className="group relative flex items-center justify-center w-5 h-5 cursor-pointer"
                >
                  <span
                    className={`w-2 h-2 rounded-full transition-all duration-300 ${
                      isActive
                        ? 'bg-[#c88c32] scale-125 shadow-[0_0_8px_rgba(200,140,50,0.75)]'
                        : 'bg-[#223668]/35 group-hover:bg-[#223668]'
                    }`}
                  />
                  <span className="pointer-events-none absolute left-6 whitespace-nowrap px-2 py-0.5 rounded bg-[#223668] border border-[#dec8a0]/40 text-[10px] font-semibold tracking-[0.14em] text-white opacity-0 group-hover:opacity-100 transition-opacity shadow-md">
                    {chap.code} // {chap.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <span className="lc-font-heading text-[9px] tracking-[0.22em] text-[#223668] font-bold uppercase [writing-mode:vertical-rl] rotate-180 select-none bg-white/85 px-1 py-1.5 rounded border border-[#223668]/15">
          {activeChapter.code} · {activeChapter.label}
        </span>
      </aside>

      {/* Bottom Floating Chapter Pill (Appears on Scroll for Mobile/Tablet; Keeps Right Audio Clear) */}
      {(activeIdx > 0 || progress > 0.04) && (
        <div className="fixed bottom-4 left-3.5 sm:left-5 z-40 xl:hidden pointer-events-none">
          <button
            type="button"
            onClick={() => {
              const next = CHAPTERS[(activeIdx + 1) % CHAPTERS.length];
              scrollToChapter(next.id);
            }}
            className="pointer-events-auto inline-flex items-center gap-2 px-3 py-2 rounded-full bg-white/95 backdrop-blur-md border border-[#223668]/20 text-[#223668] text-[10px] font-bold tracking-[0.14em] uppercase shadow-lg cursor-pointer"
            aria-label="Jump to next section"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#c88c32] animate-pulse" />
            <span>
              {activeChapter.code} / 0{CHAPTERS.length} · {activeChapter.label}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
