import { useEffect, useState, type FormEvent } from 'react';
import {
  Bell,
  Clock,
  Compass,
  Eye,
  EyeOff,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import type { CurrencyCode } from '../../store/currencySlice';
import type { ActivityItem, ActivityKind } from '../../types/activity';
import { formatPrice } from '../../utils/format';
import { storage } from '../../utils/storage';
import { CurrencyPriceInput } from '../common/CurrencyPriceInput';
import { EmptyState } from '../common/EmptyState';
import { ImageWithFallback } from '../common/ImageWithFallback';

const CATEGORIES_BY_KIND: Record<ActivityKind, string[]> = {
  experience: ['Ẩm thực', 'Ngoài trời', 'Nghệ thuật & Thủ công', 'Văn hóa & Biển', 'Sức khỏe'],
  service: ['Đầu bếp riêng', 'Nhiếp ảnh', 'Spa & Thư giãn', 'Đưa đón sân bay', 'Trang trí tiệc'],
};

const DEFAULT_IMAGES_BY_KIND: Record<ActivityKind, string> = {
  experience:
    'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=900&q=80',
  service:
    'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=900&q=80',
};

interface HostActivitiesSectionProps {
  kind: ActivityKind;
  items: ActivityItem[];
  currency: CurrencyCode;
  onCreate: () => void;
  onEdit: (item: ActivityItem) => void;
  onToggleStatus: (item: ActivityItem) => void;
  onDelete: (item: ActivityItem) => void;
}

/** Displays and manages host-published experiences or services inside the Hosting dashboard. */
export function HostActivitiesSection({
  kind,
  items,
  currency,
  onCreate,
  onEdit,
  onToggleStatus,
  onDelete,
}: HostActivitiesSectionProps) {
  const isExperience = kind === 'experience';
  const publicRoute = isExperience ? ROUTES.EXPERIENCES : ROUTES.SERVICES;
  const label = isExperience ? 'trải nghiệm' : 'dịch vụ';

  if (items.length === 0) {
    return (
      <EmptyState
        icon={isExperience ? <Compass className="h-10 w-10" /> : <Bell className="h-10 w-10" />}
        title={`Bạn chưa đăng ${label} nào`}
        description={`Tạo ${label} bản địa của riêng bạn để du khách có thể tìm kiếm và đặt lịch trực tiếp trên mục ${isExperience ? 'Trải nghiệm' : 'Dịch vụ'}.`}
        action={
          <button
            type="button"
            onClick={onCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF385C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#E31C5F]"
          >
            <Plus className="h-4 w-4" /> Đăng {label} đầu tiên
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500">
        <span>
          Các {label} ở trạng thái <strong>Đang hiển thị</strong> sẽ xuất hiện công khai tại trang{' '}
          <Link to={publicRoute} className="font-bold text-[#FF385C] hover:underline">
            {isExperience ? 'Trải nghiệm' : 'Dịch vụ'}
          </Link>
          .
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const isHidden = item.status === 'hidden';
          return (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white airbnb-card-shadow"
            >
              <div className="relative h-44 w-full bg-neutral-100">
                <ImageWithFallback
                  src={item.image}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
                <span
                  className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-xs ${
                    isHidden ? 'bg-neutral-800/85 text-white' : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {isHidden ? 'Đang ẩn' : 'Đang hiển thị'}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <p className="flex items-center gap-1 text-[11px] font-bold text-[#FF385C]">
                    <MapPin className="h-3.5 w-3.5" />
                    {item.city} · {item.category}
                  </p>
                  <h3 className="mt-1 line-clamp-2 text-base font-bold text-neutral-900">
                    {item.title}
                  </h3>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-neutral-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {item.duration}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> Tối đa {item.maxGuests} khách
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3">
                  <span className="text-sm font-bold text-neutral-950">
                    {formatPrice(item.priceUsd, currency)}
                    <span className="text-xs font-normal text-neutral-500">
                      {isExperience ? ' / khách' : ' / gói'}
                    </span>
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleStatus(item)}
                      className="rounded-lg p-1.5 text-neutral-600 hover:bg-neutral-100"
                      title={isHidden ? 'Hiển thị công khai' : 'Ẩn tạm thời'}
                    >
                      {isHidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                      title={`Chỉnh sửa ${label}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      title={`Xóa ${label}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

interface HostActivityModalProps {
  open: boolean;
  kind: ActivityKind;
  editingItem: ActivityItem | null;
  hostUserId: number;
  hostName: string;
  defaultCity: string;
  onClose: () => void;
  onSaved: () => void;
}

/** Modal form allowing an approved host to create or edit an experience or service. */
export function HostActivityModal({
  open,
  kind,
  editingItem,
  hostUserId,
  hostName,
  defaultCity,
  onClose,
  onSaved,
}: HostActivityModalProps) {
  const [formKind, setFormKind] = useState<ActivityKind>(kind);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES_BY_KIND[kind][0]);
  const [city, setCity] = useState(defaultCity);
  const [duration, setDuration] = useState('2 giờ');
  const [maxGuests, setMaxGuests] = useState(8);
  const [priceUsd, setPriceUsd] = useState(25);
  const [image, setImage] = useState(DEFAULT_IMAGES_BY_KIND[kind]);
  const [highlightsText, setHighlightsText] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setFormKind(editingItem.kind);
      setTitle(editingItem.title);
      setCategory(editingItem.category);
      setCity(editingItem.city);
      setDuration(editingItem.duration);
      setMaxGuests(editingItem.maxGuests);
      setPriceUsd(editingItem.priceUsd);
      setImage(editingItem.image);
      setHighlightsText(editingItem.highlights.join('\n'));
    } else {
      setFormKind(kind);
      setTitle('');
      setCategory(CATEGORIES_BY_KIND[kind][0]);
      setCity(defaultCity || 'Hồ Chí Minh');
      setDuration(kind === 'experience' ? '2,5 giờ' : '2 giờ');
      setMaxGuests(kind === 'experience' ? 8 : 10);
      setPriceUsd(kind === 'experience' ? 25 : 45);
      setImage(DEFAULT_IMAGES_BY_KIND[kind]);
      setHighlightsText('');
    }
  }, [open, editingItem, kind, defaultCity]);

  if (!open) return null;

  const isExperience = formKind === 'experience';
  const categories = CATEGORIES_BY_KIND[formKind];

  const handleKindChange = (nextKind: ActivityKind) => {
    setFormKind(nextKind);
    setCategory(CATEGORIES_BY_KIND[nextKind][0]);
    if (!editingItem) {
      setImage(DEFAULT_IMAGES_BY_KIND[nextKind]);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error(`Vui lòng nhập tên ${isExperience ? 'trải nghiệm' : 'dịch vụ'}`);
      return;
    }

    const parsedHighlights = highlightsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload: ActivityItem = {
      id: editingItem?.id || `${formKind === 'experience' ? 'exp' : 'srv'}-host-${Date.now()}`,
      kind: formKind,
      title: title.trim(),
      category,
      city: city.trim() || 'Hồ Chí Minh',
      hostName: editingItem?.hostName || hostName,
      hostTitle: editingItem?.hostTitle || 'Chủ nhà Airbnb đã xác minh',
      duration: duration.trim() || '2 giờ',
      maxGuests: Math.max(1, Number(maxGuests) || 1),
      priceUsd: Math.max(1, Number(priceUsd) || 1),
      rating: editingItem?.rating || 5,
      reviewCount: editingItem?.reviewCount || 0,
      image: image.trim() || DEFAULT_IMAGES_BY_KIND[formKind],
      badge: editingItem?.badge || 'Mới từ Chủ nhà',
      highlights:
        parsedHighlights.length > 0
          ? parsedHighlights
          : [
              `Tổ chức trực tiếp bởi Chủ nhà ${hostName}`,
              'Chuẩn bị đầy đủ dụng cụ và hỗ trợ tận tình trong suốt lịch trình',
            ],
      hostUserId: editingItem?.hostUserId || hostUserId,
      status: editingItem?.status || 'published',
    };

    storage.saveHostActivity(payload);
    toast.success(
      editingItem
        ? `Đã cập nhật ${isExperience ? 'trải nghiệm' : 'dịch vụ'}`
        : `Đã đăng ${isExperience ? 'trải nghiệm' : 'dịch vụ'} mới thành công!`,
    );
    onSaved();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-neutral-900">
            {editingItem
              ? `Chỉnh sửa ${isExperience ? 'trải nghiệm' : 'dịch vụ'}`
              : `Đăng ${isExperience ? 'trải nghiệm' : 'dịch vụ'} mới`}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-full p-1 text-neutral-500 hover:bg-neutral-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {!editingItem && (
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-neutral-100 p-1">
              <button
                type="button"
                onClick={() => handleKindChange('experience')}
                className={`rounded-lg py-2 text-xs font-bold transition ${
                  isExperience ? 'bg-white text-neutral-950 shadow-xs' : 'text-neutral-600'
                }`}
              >
                Trải nghiệm
              </button>
              <button
                type="button"
                onClick={() => handleKindChange('service')}
                className={`rounded-lg py-2 text-xs font-bold transition ${
                  !isExperience ? 'bg-white text-neutral-950 shadow-xs' : 'text-neutral-600'
                }`}
              >
                Dịch vụ
              </button>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700">
              Tên {isExperience ? 'trải nghiệm' : 'dịch vụ'} *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isExperience
                  ? 'Ví dụ: Tour khám phá ẩm thực hẻm Sài Gòn buổi tối'
                  : 'Ví dụ: Dịch vụ chụp ảnh kỷ niệm & đưa đón sân bay'
              }
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700">Danh mục</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700">
                Thành phố *
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700">
                Thời lượng
              </label>
              <input
                type="text"
                required
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="2 giờ"
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700">
                Số khách tối đa
              </label>
              <input
                type="number"
                min={1}
                required
                value={maxGuests}
                onChange={(e) => setMaxGuests(Number(e.target.value))}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <CurrencyPriceInput
            label={isExperience ? 'Giá trải nghiệm' : 'Giá dịch vụ'}
            unitSuffix={isExperience ? '/ khách' : '/ gói'}
            valueUsd={priceUsd}
            minUsd={1}
            required
            onChangeUsd={setPriceUsd}
          />

          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700">URL Hình ảnh</label>
            <input
              type="url"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-neutral-700">
              Điểm nổi bật (mỗi dòng 1 ý)
            </label>
            <textarea
              rows={3}
              value={highlightsText}
              onChange={(e) => setHighlightsText(e.target.value)}
              placeholder={'Bao gồm nước uống chào mừng\nHướng dẫn viên bản địa nhiệt tình'}
              className="w-full rounded-xl border border-neutral-300 p-3 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-700"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#FF385C] px-5 py-2 text-sm font-bold text-white hover:bg-[#E31C5F]"
            >
              {editingItem
                ? 'Lưu thay đổi'
                : `Đăng ${isExperience ? 'trải nghiệm' : 'dịch vụ'}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
