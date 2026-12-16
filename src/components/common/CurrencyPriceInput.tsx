import { useEffect, useState, type ChangeEvent } from 'react';
import { useAppSelector } from '../../hooks/useAppSelector';
import type { CurrencyCode } from '../../store/currencySlice';
import { formatPrice, USD_TO_VND_RATE } from '../../utils/format';

interface CurrencyPriceInputProps {
  label: string;
  unitSuffix?: string;
  valueUsd: number;
  onChangeUsd: (nextUsd: number) => void;
  minUsd?: number;
  maxUsd?: number;
  required?: boolean;
  labelClassName?: string;
  inputClassName?: string;
}

const toDisplayValue = (usd: number, mode: CurrencyCode): string => {
  if (!Number.isFinite(usd)) return '';
  return mode === 'VND' ? String(Math.round(usd * USD_TO_VND_RATE)) : String(usd);
};

/** Price input allowing entry in either USD ($) or VND (₫) while storing canonical USD values. */
export function CurrencyPriceInput({
  label,
  unitSuffix = '',
  valueUsd,
  onChangeUsd,
  minUsd = 1,
  maxUsd,
  required = false,
  labelClassName = 'text-xs font-semibold text-neutral-700',
  inputClassName = 'w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm',
}: CurrencyPriceInputProps) {
  const globalCurrency = useAppSelector((state) => state.currency.code);
  const [inputCurrency, setInputCurrency] = useState<CurrencyCode>(globalCurrency);
  const [draft, setDraft] = useState<string>(() => toDisplayValue(valueUsd, globalCurrency));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    setInputCurrency(globalCurrency);
  }, [globalCurrency]);

  useEffect(() => {
    if (!isFocused) {
      setDraft(toDisplayValue(valueUsd, inputCurrency));
    }
  }, [valueUsd, inputCurrency, isFocused]);

  const handleModeSwitch = (nextMode: CurrencyCode) => {
    setInputCurrency(nextMode);
    setDraft(toDisplayValue(valueUsd, nextMode));
  };

  const clampUsd = (rawUsd: number): number => {
    let next = Math.max(minUsd, rawUsd);
    if (typeof maxUsd === 'number') {
      next = Math.min(maxUsd, next);
    }
    return next;
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setDraft(raw);
    if (raw === '') return;

    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;

    const convertedUsd =
      inputCurrency === 'VND' ? Math.round(parsed / USD_TO_VND_RATE) : Math.round(parsed);
    onChangeUsd(clampUsd(convertedUsd));
  };

  const handleBlur = () => {
    setIsFocused(false);
    setDraft(toDisplayValue(valueUsd, inputCurrency));
  };

  const minInputVal = inputCurrency === 'VND' ? minUsd * USD_TO_VND_RATE : minUsd;
  const maxInputVal =
    typeof maxUsd === 'number'
      ? inputCurrency === 'VND'
        ? maxUsd * USD_TO_VND_RATE
        : maxUsd
      : undefined;

  const counterpartText =
    inputCurrency === 'VND'
      ? `≈ ${formatPrice(valueUsd, 'USD')}${unitSuffix ? ` ${unitSuffix}` : ''}`
      : `≈ ${formatPrice(valueUsd, 'VND')}${unitSuffix ? ` ${unitSuffix}` : ''}`;

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label className={labelClassName}>
          {label} ({inputCurrency === 'VND' ? '₫ VND' : '$ USD'}
          {unitSuffix ? ` ${unitSuffix}` : ''})
        </label>

        <div className="inline-flex shrink-0 rounded-lg border border-neutral-200 bg-neutral-100 p-0.5 text-[11px] font-bold">
          {(['USD', 'VND'] as const).map((code) => {
            const active = inputCurrency === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => handleModeSwitch(code)}
                className={`rounded-md px-2 py-0.5 transition ${
                  active
                    ? 'bg-white text-neutral-950 shadow-xs'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                {code === 'USD' ? '$' : 'VND'}
              </button>
            );
          })}
        </div>
      </div>

      <input
        type="number"
        min={minInputVal}
        max={maxInputVal}
        step={inputCurrency === 'VND' ? 50000 : 1}
        required={required}
        value={draft}
        onFocus={() => setIsFocused(true)}
        onBlur={handleBlur}
        onChange={handleChange}
        className={inputClassName}
      />
      <p className="mt-1 text-[11px] text-neutral-500">{counterpartText}</p>
    </div>
  );
}
