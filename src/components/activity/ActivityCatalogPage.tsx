import { useMemo, useState } from 'react';
import { Clock, MapPin, Search, Sparkles, Star } from 'lucide-react';
import { useAppSelector } from '../../hooks/useAppSelector';
import type { ActivityItem, ActivityKind } from '../../types/activity';
import { formatPrice } from '../../utils/format';
import { matchesVietnameseKeyword } from '../../utils/vietnamese';
import { EmptyState } from '../common/EmptyState';
import { ImageWithFallback } from '../common/ImageWithFallback';
import { ActivityBookingModal } from './ActivityBookingModal';

interface ActivityCatalogPageProps {
  kind: ActivityKind;
  title: string;
  subtitle: string;
  items: ActivityItem[];
}

export function ActivityCatalogPage({
  kind,
  title,
  subtitle,
  items,
}: ActivityCatalogPageProps) {
  const currency = useAppSelector((state) => state.currency.code);
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [selectedCity, setSelectedCity] = useState('Tất cả');
  const [keyword, setKeyword] = useState('');
  const [activeItem, setActiveItem] = useState<ActivityItem | null>(null);

  const categories = useMemo(
    () => ['Tất cả', ...Array.from(new Set(items.map((item) => item.category)))],
    [items],
  );

  const cities = useMemo(
    () => ['Tất cả', ...Array.from(new Set(items.map((item) => item.city)))],
    [items],
  );

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedCategory !== 'Tất cả' && item.category !== selectedCategory) return false;
      if (selectedCity !== 'Tất cả' && item.city !== selectedCity) return false;
      if (
        keyword.trim() &&
        !matchesVietnameseKeyword(`${item.title} ${item.city} ${item.hostName}`, keyword)
      ) {
        return false;
      }
      return true;
    });
  }, [items, selectedCategory, selectedCity, keyword]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 lg:px-12">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-6 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-[#FF385C]">
            <Sparkles className="h-3.5 w-3.5" />
            {kind === 'experience' ? 'Airbnb Trải nghiệm' : 'Airbnb Dịch vụ'}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-neutral-950 sm:text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-neutral-500">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={
                kind === 'experience' ? 'Tìm trải nghiệm, thành phố...' : 'Tìm dịch vụ, chuyên gia...'
              }
              className="w-full rounded-full border border-neutral-300 py-2 pl-9 pr-4 text-sm focus:border-[#FF385C] focus:outline-none"
            />
          </div>

          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            aria-label="Chọn thành phố"
            className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-800 focus:outline-none"
          >
            {cities.map((city) => (
              <option key={city} value={city}>
                {city === 'Tất cả' ? 'Mọi thành phố' : city}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="no-scrollbar my-6 flex items-center gap-2.5 overflow-x-auto pb-1">
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition ${
                active
                  ? 'border-neutral-900 bg-neutral-900 text-white'
                  : 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-500'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Catalog Grid */}
      {filteredItems.length === 0 ? (
        <EmptyState
          title="Không tìm thấy kết quả phù hợp"
          description="Thử chọn danh mục hoặc thành phố khác."
          action={
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Tất cả');
                setSelectedCity('Tất cả');
                setKeyword('');
              }}
              className="rounded-xl bg-neutral-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Đặt lại bộ lọc
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              onClick={() => setActiveItem(item)}
              className="group cursor-pointer flex flex-col"
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-neutral-100">
                <ImageWithFallback
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                {item.badge && (
                  <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-neutral-900 shadow-xs">
                    {item.badge}
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-1 flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <MapPin className="h-3.5 w-3.5 text-[#FF385C]" />
                      {item.city} · {item.category}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-neutral-900">
                      <Star className="h-3 w-3 fill-neutral-900 text-neutral-900" />
                      {item.rating} ({item.reviewCount})
                    </span>
                  </div>
                  <h3 className="mt-1 line-clamp-2 text-[15px] font-bold text-neutral-900 group-hover:text-[#FF385C]">
                    {item.title}
                  </h3>
                  <p className="mt-1 flex items-center gap-1 text-xs text-neutral-500">
                    <Clock className="h-3.5 w-3.5" /> {item.duration} · {item.hostName}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-neutral-100 pt-2.5 text-sm">
                  <span>
                    <strong className="font-bold text-neutral-950">
                      Từ {formatPrice(item.priceUsd, currency)}
                    </strong>{' '}
                    <span className="text-xs text-neutral-500">
                      {kind === 'experience' ? '/ khách' : '/ gói'}
                    </span>
                  </span>
                  <span className="text-xs font-bold text-[#FF385C] group-hover:underline">
                    Đặt lịch →
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ActivityBookingModal
        key={activeItem?.id || 'closed'}
        item={activeItem}
        onClose={() => setActiveItem(null)}
      />
    </div>
  );
}
