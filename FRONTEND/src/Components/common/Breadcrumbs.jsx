import { ChevronRight, Home } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Semantic BreadcrumbList navigation bar styled in the Sunstone academic-fest palette.
 */
export default function Breadcrumbs({ items = [], className = '' }) {
  if (!items || items.length < 2) return null;

  return (
    <nav
      aria-label="Breadcrumb"
      className={`inline-flex flex-wrap items-center justify-center gap-1.5 px-3.5 py-1.5 rounded bg-white/95 border border-[#223668]/15 shadow-[0_4px_14px_rgba(13,13,13,0.08)] backdrop-blur-sm text-[11px] font-mono ${className}`}
    >
      <ol className="flex flex-wrap items-center justify-center gap-1.5 list-none m-0 p-0">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={item.path || item.name} className="inline-flex items-center gap-1.5">
              {idx > 0 && (
                <ChevronRight
                  size={12}
                  aria-hidden="true"
                  className="text-[#c88c32] shrink-0"
                />
              )}
              {isLast || !item.path ? (
                <span
                  aria-current="page"
                  className="text-[#223668] font-bold tracking-wide"
                >
                  {item.name}
                </span>
              ) : (
                <Link
                  to={item.path}
                  className="inline-flex items-center gap-1 text-[#6e6e6e] hover:text-[#223668] font-medium transition-colors"
                >
                  {idx === 0 && <Home size={11} aria-hidden="true" className="text-[#c88c32]" />}
                  <span>{item.name}</span>
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
