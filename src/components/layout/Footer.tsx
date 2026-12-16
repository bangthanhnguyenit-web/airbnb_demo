import { useMemo, useState } from 'react';
import { Globe } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { useAppSelector } from '../../hooks/useAppSelector';
import { formatLocationSubtitle } from '../../utils/format';
import { CurrencyModal } from '../common/CurrencyModal';

const INSPIRATION_TABS = [
  { id: 'popular', label: 'Phổ biến' },
  { id: 'beach', label: 'Ven biển' },
  { id: 'city', label: 'Thành phố' },
  { id: 'unique', label: 'Nghỉ dưỡng' },
] as const;

export function Footer() {
  const { pathname } = useLocation();
  const locations = useAppSelector((state) => state.location.locations);
  const currency = useAppSelector((state) => state.currency.code);

  const [activeTab, setActiveTab] = useState<(typeof INSPIRATION_TABS)[number]['id']>('popular');
  const [currencyModalOpen, setCurrencyModalOpen] = useState(false);

  const displayedLocations = useMemo(() => {
    if (locations.length === 0) return [];
    const rawOffset =
      activeTab === 'popular' ? 0 : activeTab === 'beach' ? 2 : activeTab === 'city' ? 4 : 6;
    const offset = rawOffset % locations.length;
    const rotated = [...locations.slice(offset), ...locations.slice(0, offset)];
    return rotated.slice(0, 12);
  }, [locations, activeTab]);

  const handleLinkClick = (targetPath: string) => {
    if (pathname === targetPath) {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    }
  };

  return (
    <footer className="border-t border-neutral-200 bg-neutral-100/80 text-neutral-700">
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8 lg:px-12">
        {/* Inspiration Section */}
        {locations.length > 0 && (
          <div className="mb-12 border-b border-neutral-200 pb-10">
            <h3 className="text-xl font-bold text-neutral-900">
              Nguồn cảm hứng cho những kỳ nghỉ sau này
            </h3>

            <div className="mt-4 flex flex-wrap gap-6 border-b border-neutral-200">
              {INSPIRATION_TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative pb-3 text-sm font-semibold transition ${
                      active
                        ? 'text-neutral-950 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-neutral-950'
                        : 'text-neutral-500 hover:text-neutral-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {displayedLocations.map((loc) => {
                const targetPath = `${ROUTES.ROOMS}/${loc.id}`;
                return (
                  <Link
                    key={`${activeTab}-${loc.id}`}
                    to={targetPath}
                    onClick={() => handleLinkClick(targetPath)}
                    className="group block"
                  >
                    <p className="truncate text-sm font-semibold text-neutral-900 group-hover:underline">
                      {loc.tenViTri}
                    </p>
                    <p className="truncate text-xs text-neutral-500">
                      {formatLocationSubtitle(loc.tinhThanh, loc.quocGia)}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer Links Grid */}
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <h4 className="mb-3 text-sm font-bold text-neutral-900">Hỗ trợ</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to={ROUTES.ROOMS} className="hover:underline">
                  Trung tâm trợ giúp
                </Link>
              </li>
              <li>
                <Link to={ROUTES.ROOMS} className="hover:underline">
                  AirCover cho khách đặt phòng
                </Link>
              </li>
              <li>
                <Link to={ROUTES.ROOMS} className="hover:underline">
                  Chính sách hủy đặt phòng
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-bold text-neutral-900">Đón tiếp khách</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to={ROUTES.BECOME_HOST} className="hover:underline">
                  Cho thuê nhà trên Airbnb
                </Link>
              </li>
              <li>
                <Link
                  to={ROUTES.HOSTING}
                  onClick={() => handleLinkClick(ROUTES.HOSTING)}
                  className="hover:underline"
                >
                  Quản lý nhà, trải nghiệm &amp; dịch vụ
                </Link>
              </li>
              <li>
                <Link to={ROUTES.PROFILE} className="hover:underline">
                  Hồ sơ thành viên
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-bold text-neutral-900">Airbnb</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to={ROUTES.ROOMS} className="hover:underline">
                  Khám phá chỗ ở nổi bật
                </Link>
              </li>
              <li>
                <Link to={ROUTES.WISHLIST} className="hover:underline">
                  Danh sách yêu thích
                </Link>
              </li>
              <li>
                <Link to={ROUTES.LOGIN} className="hover:underline">
                  Đăng nhập / Đăng ký
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Currency Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-neutral-200 pt-6 text-xs text-neutral-600 sm:flex-row">
          <p>© {new Date().getFullYear()} Airbnb Clone — Dự án cuối khóa BCFE CyberSoft</p>
          <div className="flex items-center gap-4 font-semibold text-neutral-900">
            <button
              type="button"
              onClick={() => setCurrencyModalOpen(true)}
              className="flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-neutral-200/70"
            >
              <Globe className="h-4 w-4" /> Tiếng Việt (VN)
            </button>
            <button
              type="button"
              onClick={() => setCurrencyModalOpen(true)}
              className="rounded-lg px-2 py-1 hover:bg-neutral-200/70"
            >
              {currency === 'VND' ? '₫ VND' : '$ USD'}
            </button>
          </div>
        </div>
      </div>

      <CurrencyModal open={currencyModalOpen} onClose={() => setCurrencyModalOpen(false)} />
    </footer>
  );
}
