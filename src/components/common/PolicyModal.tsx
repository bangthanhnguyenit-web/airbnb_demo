import { useEffect } from 'react';
import { CheckCircle2, X, type LucideIcon } from 'lucide-react';
import { createPortal } from 'react-dom';

export interface PolicySectionItem {
  id: string;
  title: string;
  icon: LucideIcon;
  accent: string;
  items: string[];
}

interface PolicyModalProps {
  open: boolean;
  eyebrow: string;
  title: string;
  sections: PolicySectionItem[];
  highlightedSectionId?: string | null;
  agreeLabel?: string;
  onClose: () => void;
  onAgree?: () => void;
}

/** Reusable portal modal for displaying structured house rules, safety, and booking policies. */
export function PolicyModal({
  open,
  eyebrow,
  title,
  sections,
  highlightedSectionId = null,
  agreeLabel = 'Tôi đã đọc và đồng ý',
  onClose,
  onAgree,
}: PolicyModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="policy-modal-title"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-neutral-200 px-6 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#FF385C]">{eyebrow}</p>
            <h3 id="policy-modal-title" className="mt-1 text-xl font-extrabold text-neutral-950">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-full p-1.5 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-5">
          {sections.map((section) => {
            const Icon = section.icon;
            const isHighlighted = highlightedSectionId === section.id;
            return (
              <section
                key={section.id}
                className={`rounded-2xl border p-4 transition sm:p-5 ${
                  isHighlighted
                    ? 'border-[#FF385C]/50 bg-rose-50/35 ring-2 ring-[#FF385C]/20'
                    : 'border-neutral-200/90 bg-neutral-50/70'
                }`}
              >
                <div className="mb-3 flex items-center gap-2.5">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${section.accent}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <h4 className="text-sm font-bold text-neutral-900">{section.title}</h4>
                </div>
                <ul className="space-y-2 text-xs leading-relaxed text-neutral-700 sm:text-[13px]">
                  {section.items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-neutral-200 bg-white px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-neutral-300 px-5 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50"
          >
            Đóng
          </button>
          {onAgree && (
            <button
              type="button"
              onClick={() => {
                onAgree();
                onClose();
              }}
              className="rounded-xl bg-[#FF385C] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#E31C5F]"
            >
              {agreeLabel}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
