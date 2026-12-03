import { motion as Motion } from 'framer-motion';
import { Award, ExternalLink } from 'lucide-react';
import { educationalPartners } from './homeData.js';
import { CornerFiligree, TempleDivider } from './OrnamentDivider.jsx';

function PartnerCard({ partner, idx }) {
  const cardContent = (
    <div className="group relative h-full rounded-xl bg-white border border-[#0d0d0d]/10 shadow-[4px_4px_14px_rgba(13,13,13,0.05)] hover:border-[#223668]/35 hover:shadow-[0_16px_36px_rgba(34,54,104,0.12)] hover:-translate-y-1 transition-all duration-300 p-6 flex flex-col items-center text-center overflow-hidden">
      <CornerFiligree className="absolute top-2 left-2 opacity-55 group-hover:opacity-100 transition-opacity" />
      <CornerFiligree className="absolute bottom-2 right-2 rotate-180 opacity-55 group-hover:opacity-100 transition-opacity" />

      <div
        className={`w-full h-24 sm:h-28 rounded-lg px-6 py-4 flex items-center justify-center mb-5 transition-transform duration-300 group-hover:scale-[1.02] ${
          partner.darkLogoBg
            ? 'bg-gradient-to-br from-[#223668] via-[#1a2950] to-[#151f38] border border-[#223668]/25 shadow-inner'
            : 'bg-[#f5f6fa] border border-[#223668]/12'
        }`}
      >
        <img
          src={partner.logo}
          alt={partner.alt}
          loading="lazy"
          className="max-h-11 sm:max-h-12 w-auto max-w-[200px] object-contain"
        />
      </div>

      <span className="text-[10px] uppercase tracking-[0.18em] text-[#c88c32] font-bold mb-1">
        {partner.eyebrow}
      </span>
      <h3 className="lc-font-heading text-base sm:text-lg font-bold text-[#223668] group-hover:text-[#c88c32] transition-colors inline-flex items-center gap-1.5">
        <span>{partner.name}</span>
        {partner.href && (
          <ExternalLink size={13} className="text-[#c88c32] opacity-80 group-hover:opacity-100" />
        )}
      </h3>
    </div>
  );

  return (
    <Motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.55, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
      className="h-full"
    >
      {partner.href ? (
        <a
          href={partner.href}
          target="_blank"
          rel="noopener noreferrer"
          className="block h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c88c32] rounded-xl"
        >
          {cardContent}
        </a>
      ) : (
        <article className="h-full">{cardContent}</article>
      )}
    </Motion.div>
  );
}

export default function EducationalPartnersSection() {
  return (
    <section
      id="partners"
      aria-label="Our Educational Partners"
      className="relative z-10 py-18 sm:py-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-white via-[#fcfaf5] to-[#f2e8d9] border-t border-[#0d0d0d]/10 overflow-hidden"
    >
      <div className="max-w-6xl mx-auto">
        <Motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-10 sm:mb-12"
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-[#223668]/15 text-[#223668] text-[10px] sm:text-[11px] uppercase tracking-[0.22em] font-bold mb-4 shadow-xs">
            <Award size={13} className="text-[#c88c32]" />
            <span>Academic Collaborations</span>
          </span>
          <h2 className="lc-font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0d0d0d]">
            OUR <span className="text-[#c88c32]">EDUCATIONAL PARTNERS</span>
          </h2>
          <TempleDivider className="my-4" />
          <p className="text-[#6e6e6e] text-sm sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Industry-aligned learning partners supporting student excellence and campus innovation at CROSSROADS 2k27.
          </p>
        </Motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7 max-w-5xl mx-auto">
          {educationalPartners.map((partner, idx) => (
            <PartnerCard key={partner.name} partner={partner} idx={idx} />
          ))}
        </div>
      </div>
    </section>
  );
}
