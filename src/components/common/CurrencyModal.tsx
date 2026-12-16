import { Check, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useAppDispatch } from '../../hooks/useAppDispatch';
import { useAppSelector } from '../../hooks/useAppSelector';
import { setCurrency, type CurrencyCode } from '../../store/currencySlice';

interface CurrencyModalProps {
  open: boolean;
  onClose: () => void;
}

const CURRENCIES: { code: CurrencyCode; name: string; symbol: string }[] = [
  { code: 'USD', name: 'Đô la Mỹ', symbol: 'USD – $' },
  { code: 'VND', name: 'Đồng Việt Nam', symbol: 'VND – ₫' },
];

export function CurrencyModal({ open, onClose }: CurrencyModalProps) {
  const dispatch = useAppDispatch();
  const currentCurrency = useAppSelector((state) => state.currency.code);

  if (!open) return null;

  const handleSelect = (code: CurrencyCode) => {
    dispatch(setCurrency(code));
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between border-b border-neutral-200 pb-3">
          <h3 className="text-lg font-extrabold text-neutral-900">Ngôn ngữ & Tiền tệ</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-full p-1.5 text-neutral-500 hover:bg-neutral-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-5">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-neutral-500">
            Ngôn ngữ hiện tại
          </p>
          <div className="rounded-xl border border-neutral-900 bg-neutral-50 px-4 py-3 text-sm font-semibold text-neutral-900">
            Tiếng Việt (Việt Nam)
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-neutral-500">
            Chọn đơn vị tiền tệ
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {CURRENCIES.map((item) => {
              const active = currentCurrency === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleSelect(item.code)}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                    active
                      ? 'border-neutral-900 bg-neutral-50'
                      : 'border-neutral-200 hover:border-neutral-400'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-neutral-900">{item.name}</p>
                    <p className="text-xs text-neutral-500">{item.symbol}</p>
                  </div>
                  {active && <Check className="h-4 w-4 text-neutral-900" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

