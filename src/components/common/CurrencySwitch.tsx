import { useAppDispatch } from '../../hooks/useAppDispatch';
import { useAppSelector } from '../../hooks/useAppSelector';
import { setCurrency, type CurrencyCode } from '../../store/currencySlice';

interface CurrencySwitchProps {
  compact?: boolean;
  className?: string;
}

const OPTIONS: { code: CurrencyCode; fullLabel: string; shortLabel: string }[] = [
  { code: 'USD', fullLabel: '$ USD', shortLabel: '$' },
  { code: 'VND', fullLabel: '₫ VND', shortLabel: '₫' },
];

/** Segmented currency toggle switching the application between USD ($) and VND (₫). */
export function CurrencySwitch({ compact = false, className = '' }: CurrencySwitchProps) {
  const dispatch = useAppDispatch();
  const currency = useAppSelector((state) => state.currency.code);

  return (
    <div
      role="group"
      aria-label="Chọn đơn vị tiền tệ"
      className={`inline-flex items-center rounded-full border border-neutral-200 bg-neutral-100 p-0.5 ${className}`}
    >
      {OPTIONS.map((opt) => {
        const active = currency === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => dispatch(setCurrency(opt.code))}
            aria-pressed={active}
            title={`Hiển thị giá theo ${opt.code}`}
            className={`rounded-full font-bold transition ${
              compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
            } ${
              active
                ? 'bg-white text-neutral-950 shadow-xs'
                : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            {compact ? (
              opt.shortLabel
            ) : (
              <>
                <span className="sm:hidden">{opt.shortLabel}</span>
                <span className="hidden sm:inline">{opt.fullLabel}</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
