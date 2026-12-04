import { useRef } from 'react';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import { Sparkles, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { institutionalPartners, teamMembers } from './homeData.js';
import { CornerFiligree, TempleDivider } from './OrnamentDivider.jsx';
import { BlurText, ShinyText } from './ReactBitsMotion.jsx';

function GuardianCard({ member, idx }) {
  const cardRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const onMove = (e) => {
    if (prefersReducedMotion || !cardRef.current || window.innerWidth < 768) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 7;
    const rx = (0.5 - py) * 7;
    cardRef.current.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    cardRef.current.style.setProperty('--my', `${e.clientY - rect.top}px`);
    cardRef.current.style.transform = `perspective(850px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-5px)`;
  };

  const onLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.transform = 'perspective(850px) rotateX(0deg) rotateY(0deg) translateY(0px)';
  };

  return (
    <Motion.article
      layout
      initial={
        prefersReducedMotion
          ? false
          : { opacity: 0, scale: 0.94, y: 26, rotateZ: idx % 2 === 0 ? -1.5 : 1.5 }
      }
      whileInView={{ opacity: 1, scale: 1, y: 0, rotateZ: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      exit={{ opacity: 0, scale: 0.94, y: 10 }}
      transition={{
        type: 'spring',
        stiffness: 160,
        damping: 20,
        delay: Math.min((idx % 4) * 0.055, 0.22),
      }}
      className="h-full"
    >
      <div
        ref={cardRef}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="group relative h-full rounded-lg overflow-hidden bg-white border border-[#0d0d0d]/10 shadow-[4px_4px_12px_rgba(13,13,13,0.05)] hover:border-[#223668]/35 hover:shadow-[0_14px_32px_rgba(34,54,104,0.12)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] flex flex-col will-change-transform"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-20"
          style={{
            background:
              'radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), rgba(200, 140, 50, 0.14), transparent 65%)',
          }}
        />

        <CornerFiligree className="absolute top-2 left-2 z-20 opacity-60 group-hover:opacity-100 transition-opacity" />

        {member.featured && (
          <div className="absolute top-3 right-3 z-20 px-2.5 py-1 rounded bg-[#223668] shadow-md">
            <span className="text-[10px] font-bold text-[#dec8a0] flex items-center gap-1 uppercase tracking-[0.12em]">
              <Sparkles size={11} />
              Leadership
            </span>
          </div>
        )}

        <div className="relative h-64 sm:h-72 overflow-hidden bg-[#f5f6fa]">
          <img
            src={member.image}
            alt={member.name}
            loading="lazy"
            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent opacity-50" />
        </div>

        <div className="relative -mt-4 bg-white border-t border-[#223668]/12 p-5 text-center flex-1 flex flex-col justify-between">
          <div>
            <h3 className="lc-font-heading text-base sm:text-lg font-bold text-[#223668] group-hover:text-[#c88c32] transition-colors leading-snug">
              {member.name}
            </h3>
            <div className="inline-block px-3 py-1 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 my-2.5">
              <span className="text-[#c88c32] font-bold text-[11px] sm:text-xs tracking-[0.06em] uppercase leading-snug block">
                {member.role}
              </span>
            </div>
          </div>
          <p className="text-[#6e6e6e] text-xs mt-1">{member.dept}</p>
        </div>
      </div>
    </Motion.article>
  );
}

export default function LeadershipSection({ teamCategory, setTeamCategory }) {
  const categories = ['All', 'Executive Leadership', 'Department Heads'];

  const filteredMembers = teamMembers.filter(
    (m) => teamCategory === 'All' || m.category === teamCategory
  );

  return (
    <section
      aria-label="Fest Leadership and Patrons"
      className="relative z-10 py-18 sm:py-28 px-4 sm:px-6 lg:px-8 bg-[#f5f6fa] border-t border-[#0d0d0d]/10"
    >
      <div className="max-w-7xl mx-auto">
        <Motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-12 sm:mb-14"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-white border border-[#223668]/15 text-[#223668] text-[10px] sm:text-[11px] uppercase tracking-[0.22em] font-bold mb-4 shadow-xs">
            Council &amp; Patronage
          </span>
          <h2 className="lc-font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0d0d0d]">
            <BlurText text="FEST" wordClassName="text-[#0d0d0d]" />{' '}
            <ShinyText className="text-[#c88c32]">LEADERSHIP</ShinyText>{' '}
            <BlurText text="& PATRONS" wordClassName="text-[#0d0d0d]" delay={0.1} />
          </h2>
          <TempleDivider className="my-4" />
          <p className="text-[#6e6e6e] text-sm sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Meet the academic patrons, faculty mentors, and organizing leadership guiding CROSSROADS 2k27.
          </p>

          {/* Preserved Educational Partner, Host Institution & Student Team Logos */}
          <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-5 mt-8">
            {institutionalPartners.map((partner) => (
              <a
                key={partner.title}
                href={partner.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 px-4 py-2.5 rounded-lg bg-white border border-[#0d0d0d]/10 hover:border-[#223668]/35 transition-all duration-300 shadow-[4px_4px_12px_rgba(13,13,13,0.05)] hover:-translate-y-0.5"
              >
                <div className="bg-[#f5f6fa] border border-[#0d0d0d]/5 p-1.5 rounded-md flex items-center justify-center">
                  <img
                    src={partner.logo}
                    alt={partner.alt}
                    loading="lazy"
                    className="h-8 sm:h-9 w-auto object-contain max-w-[105px]"
                  />
                </div>
                <div className="text-left">
                  <span className="text-[10px] uppercase tracking-[0.14em] text-[#c88c32] font-bold block">
                    {partner.eyebrow}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[#223668] group-hover:text-[#c88c32] transition-colors block">
                    {partner.title}
                  </span>
                </div>
              </a>
            ))}
          </div>

          {/* Preserved Category Filter Pills with Sliding Navy Highlight */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mt-8">
            {categories.map((cat) => {
              const active = teamCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setTeamCategory(cat)}
                  className={`relative lc-font-heading px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold tracking-[0.08em] uppercase transition-colors duration-300 cursor-pointer border ${
                    active
                      ? 'text-white border-transparent'
                      : 'bg-white text-[#22366a] hover:text-[#223668] border-[#0d0d0d]/12 hover:border-[#223668]/40'
                  }`}
                >
                  {active && (
                    <Motion.span
                      layoutId="guardianFilterPill"
                      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                      className="absolute inset-0 rounded-full bg-[#223668] shadow-md"
                    />
                  )}
                  <span className="relative z-10">
                    {cat === 'All'
                      ? 'All Leadership'
                      : cat === 'Department Heads'
                      ? 'Department & Program Heads'
                      : cat}
                  </span>
                </button>
              );
            })}
          </div>
        </Motion.div>

        <Motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
          <AnimatePresence mode="popLayout">
            {filteredMembers.map((member, idx) => (
              <GuardianCard key={member.name} member={member} idx={idx} />
            ))}
          </AnimatePresence>
        </Motion.div>

        <div className="mt-10 text-center">
          <Link
            to="/team"
            className="lc-stone-btn lc-font-heading inline-flex items-center gap-2 px-6 py-3 rounded font-bold text-xs uppercase tracking-[0.14em]"
          >
            <span>View Full Leadership Council Page</span>
            <ArrowRight size={14} className="text-[#c88c32]" />
          </Link>
        </div>
      </div>
    </section>
  );
}
