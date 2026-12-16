import { removeVietnameseTones } from '../utils/vietnamese';

export const COUNTRY_OPTIONS = [
  'Việt Nam',
  'Thái Lan',
  'Singapore',
  'Nhật Bản',
  'Hàn Quốc',
  'Úc',
  'Hoa Kỳ',
  'Pháp',
  'Anh',
];

export interface VietnamProvince34 {
  code: number;
  name: string;
  postalCode: string;
  fallbackWards: string[];
}

/**
 * Official 34 centrally-administered Provinces & Municipalities of Vietnam (2-tier model: Province -> Ward/Commune/Special Zone)
 * paired with official administrative codes matching https://provinces.open-api.vn/api/v2/.
 */
export const VIETNAM_34_PROVINCES: VietnamProvince34[] = [
  {
    code: 1,
    name: 'Thành phố Hà Nội',
    postalCode: '100000',
    fallbackWards: [
      'Phường Hoàn Kiếm',
      'Phường Cửa Nam',
      'Phường Ba Đình',
      'Phường Ngọc Hà',
      'Phường Giảng Võ',
      'Phường Tây Hồ',
      'Phường Phú Thượng',
      'Phường Hồng Hà',
      'Phường Đống Đa',
      'Phường Kim Liên',
      'Phường Hai Bà Trưng',
      'Phường Bạch Mai',
      'Phường Cầu Giấy',
      'Phường Nghĩa Đô',
      'Phường Yên Hòa',
      'Phường Thanh Xuân',
      'Phường Từ Liêm',
      'Phường Long Biên',
      'Phường Hà Đông',
      'Xã Sóc Sơn',
    ],
  },
  {
    code: 79,
    name: 'Thành phố Hồ Chí Minh',
    postalCode: '700000',
    fallbackWards: [
      'Phường Sài Gòn',
      'Phường Tân Định',
      'Phường Bến Thành',
      'Phường Cầu Ông Lãnh',
      'Phường Bàn Cờ',
      'Phường Xuân Hòa',
      'Phường Nhiêu Lộc',
      'Phường Xóm Chiếu',
      'Phường Khánh Hội',
      'Phường Vĩnh Hội',
      'Phường Chợ Quán',
      'Phường An Đông',
      'Phường Chợ Lớn',
      'Phường Phú Lâm',
      'Phường Bình Tây',
      'Phường Bình Tiên',
      'Phường Bình Phú',
      'Phường Bình Thạnh',
      'Phường Gia Định',
      'Phường Thạnh Mỹ Tây',
      'Phường Bình Lợi Trung',
      'Phường Phú Nhuận',
      'Phường Cầu Kiệu',
      'Phường Đức Nhuận',
      'Phường Tân Sơn Hòa',
      'Phường Tân Sơn Nhất',
      'Phường Tân Hòa',
      'Phường Bảy Hiền',
      'Phường Tân Bình',
      'Phường Tân Sơn',
      'Phường Tây Thạnh',
      'Phường Tân Sơn Nhì',
      'Phường Phú Thọ Hòa',
      'Phường Tân Phú',
      'Phường Phú Thạnh',
      'Phường Bình Hưng Hòa',
      'Phường Bình Tân',
      'Phường Bình Trị Đông',
      'Phường Tân Tạo',
      'Phường An Lạc',
      'Phường Tân Thuận',
      'Phường Phú Thuận',
      'Phường Tân Mỹ',
      'Phường Tân Hưng',
      'Phường Thủ Đức',
      'Phường Hiệp Bình',
      'Phường Tam Bình',
      'Phường Linh Xuân',
      'Phường An Khánh',
      'Phường Bình Trưng',
      'Phường Cát Lái',
      'Phường Gò Vấp',
      'Phường Hạnh Thông',
      'Phường An Nhơn',
      'Phường Thủ Dầu Một',
      'Phường Dĩ An',
      'Phường Thuận An',
      'Phường Vũng Tàu',
      'Phường Tam Thắng',
      'Phường Rạch Dừa',
      'Xã Nhà Bè',
      'Xã Bình Chánh',
      'Xã Hóc Môn',
      'Xã Củ Chi',
      'Đặc khu Côn Đảo',
    ],
  },
  {
    code: 48,
    name: 'Thành phố Đà Nẵng',
    postalCode: '550000',
    fallbackWards: [
      'Phường Hải Châu',
      'Phường Hòa Cường',
      'Phường Thanh Khê',
      'Phường An Khê',
      'Phường An Hải',
      'Phường Sơn Trà',
      'Phường Ngũ Hành Sơn',
      'Phường Liên Chiểu',
      'Phường Hòa Khánh',
      'Phường Cẩm Lệ',
      'Phường Hội An',
      'Phường Hội An Đông',
      'Phường Hội An Tây',
      'Phường Tam Kỳ',
      'Đặc khu Hoàng Sa',
    ],
  },
  {
    code: 92,
    name: 'Thành phố Cần Thơ',
    postalCode: '900000',
    fallbackWards: [
      'Phường Ninh Kiều',
      'Phường Cái Khế',
      'Phường Tân An',
      'Phường An Bình',
      'Phường Cái Răng',
      'Phường Hưng Phú',
      'Phường Bình Thủy',
      'Phường Long Tuyền',
      'Phường Thới An Đông',
      'Phường Vị Thanh',
      'Phường Sóc Trăng',
    ],
  },
  {
    code: 31,
    name: 'Thành phố Hải Phòng',
    postalCode: '180000',
    fallbackWards: [
      'Phường Hồng Bàng',
      'Phường Ngô Quyền',
      'Phường Gia Viên',
      'Phường Lê Chân',
      'Phường Hải An',
      'Phường Đồ Sơn',
      'Phường Hải Dương',
      'Đặc khu Cát Hải',
    ],
  },
  {
    code: 46,
    name: 'Thành phố Huế',
    postalCode: '530000',
    fallbackWards: [
      'Phường Thuận Hóa',
      'Phường Phú Xuân',
      'Phường An Cựu',
      'Phường Thủy Xuân',
      'Phường Vỹ Dạ',
      'Phường Hương Thủy',
      'Xã Chân Mây - Lăng Cô',
    ],
  },
  { code: 4, name: 'Tỉnh Cao Bằng', postalCode: '270000', fallbackWards: ['Phường Thục Phán', 'Phường Nùng Trí Cao', 'Phường Tân Giang'] },
  { code: 8, name: 'Tỉnh Tuyên Quang', postalCode: '300000', fallbackWards: ['Phường Minh Xuân', 'Phường Nông Tiến', 'Phường Hà Giang 1', 'Phường Hà Giang 2'] },
  { code: 11, name: 'Tỉnh Điện Biên', postalCode: '380000', fallbackWards: ['Phường Điện Biên Phủ', 'Phường Mường Thanh'] },
  { code: 12, name: 'Tỉnh Lai Châu', postalCode: '390000', fallbackWards: ['Phường Tân Phong', 'Phường Đoàn Kết'] },
  { code: 14, name: 'Tỉnh Sơn La', postalCode: '360000', fallbackWards: ['Phường Tô Hiệu', 'Phường Chiềng An', 'Phường Mộc Châu'] },
  { code: 15, name: 'Tỉnh Lào Cai', postalCode: '330000', fallbackWards: ['Phường Lào Cai', 'Phường Cam Đường', 'Phường Sa Pa', 'Phường Yên Bái'] },
  { code: 19, name: 'Tỉnh Thái Nguyên', postalCode: '250000', fallbackWards: ['Phường Phan Đình Phùng', 'Phường Quyết Thắng', 'Phường Bắc Kạn'] },
  { code: 20, name: 'Tỉnh Lạng Sơn', postalCode: '240000', fallbackWards: ['Phường Lương Văn Tri', 'Phường Tam Thanh', 'Phường Đông Kinh'] },
  { code: 22, name: 'Tỉnh Quảng Ninh', postalCode: '200000', fallbackWards: ['Phường Bãi Cháy', 'Phường Hồng Gai', 'Phường Hạ Long', 'Phường Tuần Châu', 'Đặc khu Vân Đồn', 'Đặc khu Cô Tô'] },
  { code: 24, name: 'Tỉnh Bắc Ninh', postalCode: '220000', fallbackWards: ['Phường Kinh Bắc', 'Phường Võ Cường', 'Phường Bắc Giang', 'Phường Từ Sơn'] },
  { code: 25, name: 'Tỉnh Phú Thọ', postalCode: '290000', fallbackWards: ['Phường Việt Trì', 'Phường Nông Trang', 'Phường Vĩnh Yên', 'Phường Hòa Bình'] },
  { code: 33, name: 'Tỉnh Hưng Yên', postalCode: '160000', fallbackWards: ['Phường Phố Hiến', 'Phường Sơn Nam', 'Phường Thái Bình'] },
  { code: 37, name: 'Tỉnh Ninh Bình', postalCode: '430000', fallbackWards: ['Phường Hoa Lư', 'Phường Tây Hoa Lư', 'Phường Nam Định', 'Phường Phủ Lý'] },
  { code: 38, name: 'Tỉnh Thanh Hóa', postalCode: '440000', fallbackWards: ['Phường Hạc Thành', 'Phường Sầm Sơn', 'Phường Hàm Rồng'] },
  { code: 40, name: 'Tỉnh Nghệ An', postalCode: '460000', fallbackWards: ['Phường Trường Vinh', 'Phường Thành Vinh', 'Phường Cửa Lò'] },
  { code: 42, name: 'Tỉnh Hà Tĩnh', postalCode: '480000', fallbackWards: ['Phường Thành Sen', 'Phường Trần Phú', 'Phường Sông Trí'] },
  { code: 44, name: 'Tỉnh Quảng Trị', postalCode: '520000', fallbackWards: ['Phường Đông Hà', 'Phường Nam Đông Hà', 'Phường Đồng Hới', 'Đặc khu Cồn Cỏ'] },
  { code: 51, name: 'Tỉnh Quảng Ngãi', postalCode: '570000', fallbackWards: ['Phường Cẩm Thành', 'Phường Nghĩa Lộ', 'Phường Kon Tum', 'Đặc khu Lý Sơn'] },
  { code: 52, name: 'Tỉnh Gia Lai', postalCode: '600000', fallbackWards: ['Phường Pleiku', 'Phường Quy Nhơn', 'Phường Quy Nhơn Nam', 'Phường Ghềnh Ráng'] },
  { code: 56, name: 'Tỉnh Khánh Hòa', postalCode: '650000', fallbackWards: ['Phường Nha Trang', 'Phường Bắc Nha Trang', 'Phường Nam Nha Trang', 'Phường Tây Nha Trang', 'Phường Cam Ranh', 'Phường Phan Rang', 'Đặc khu Trường Sa'] },
  { code: 66, name: 'Tỉnh Đắk Lắk', postalCode: '630000', fallbackWards: ['Phường Buôn Ma Thuột', 'Phường Tân An', 'Phường Tuy Hòa', 'Phường Phú Yên'] },
  { code: 68, name: 'Tỉnh Lâm Đồng', postalCode: '670000', fallbackWards: ['Phường Xuân Hương - Đà Lạt', 'Phường Cam Ly - Đà Lạt', 'Phường Lâm Viên - Đà Lạt', 'Phường Lang Biang - Đà Lạt', 'Phường Phan Thiết', 'Phường Mũi Né', 'Phường Hàm Tiến', 'Đặc khu Phú Quý'] },
  { code: 75, name: 'Tỉnh Đồng Nai', postalCode: '810000', fallbackWards: ['Phường Trấn Biên', 'Phường Biên Hòa', 'Phường Tam Hiệp', 'Phường Long Khánh', 'Phường Bình Phước'] },
  { code: 80, name: 'Tỉnh Tây Ninh', postalCode: '840000', fallbackWards: ['Phường Tân Ninh', 'Phường Ninh Thạnh', 'Phường Long An', 'Phường Trảng Bàng'] },
  { code: 82, name: 'Tỉnh Đồng Tháp', postalCode: '870000', fallbackWards: ['Phường Cao Lãnh', 'Phường Mỹ Ngãi', 'Phường Mỹ Tho', 'Phường Sa Đéc'] },
  { code: 86, name: 'Tỉnh Vĩnh Long', postalCode: '890000', fallbackWards: ['Phường Long Châu', 'Phường Phước Hậu', 'Phường Bến Tre', 'Phường Trà Vinh'] },
  { code: 91, name: 'Tỉnh An Giang', postalCode: '880000', fallbackWards: ['Phường Long Xuyên', 'Phường Rạch Giá', 'Phường Châu Đốc', 'Phường Hà Tiên', 'Đặc khu Phú Quốc', 'Đặc khu Thổ Châu', 'Đặc khu Kiên Hải'] },
  { code: 96, name: 'Tỉnh Cà Mau', postalCode: '970000', fallbackWards: ['Phường An Xuyên', 'Phường Tân Thành', 'Phường Bạc Liêu', 'Xã Đất Mũi'] },
];

/** Maps legacy 63 provinces or CyberSoft tourist city names to the current 34 Vietnam provinces. */
const LEGACY_CITY_TO_PROVINCE_CODE: Record<string, number> = {
  'ha noi': 1,
  'cao bang': 4,
  'tuyen quang': 8,
  'ha giang': 8,
  'dien bien': 11,
  'lai chau': 12,
  'son la': 14,
  'lao cai': 15,
  'yen bai': 15,
  'sa pa': 15,
  'thai nguyen': 19,
  'bac kan': 19,
  'lang son': 20,
  'quang ninh': 22,
  'ha long': 22,
  'bac ninh': 24,
  'bac giang': 24,
  'phu tho': 25,
  'vinh phuc': 25,
  'hoa binh': 25,
  'hai phong': 31,
  'hai duong': 31,
  'hung yen': 33,
  'thai binh': 33,
  'ninh binh': 37,
  'ha nam': 37,
  'nam dinh': 37,
  'thanh hoa': 38,
  'nghe an': 40,
  'vinh': 40,
  'ha tinh': 42,
  'quang tri': 44,
  'quang binh': 44,
  'dong hoi': 44,
  'hue': 46,
  'thua thien hue': 46,
  'da nang': 48,
  'quang nam': 48,
  'hoi an': 48,
  'quang ngai': 51,
  'kon tum': 51,
  'gia lai': 52,
  'binh dinh': 52,
  'quy nhon': 52,
  'khanh hoa': 56,
  'nha trang': 56,
  'ninh thuan': 56,
  'dak lak': 66,
  'phu yen': 66,
  'tuy hoa': 66,
  'lam dong': 68,
  'da lat': 68,
  'dak nong': 68,
  'binh thuan': 68,
  'phan thiet': 68,
  'mui ne': 68,
  'dong nai': 75,
  'bien hoa': 75,
  'binh phuoc': 75,
  'ho chi minh': 79,
  'tp hcm': 79,
  'tphcm': 79,
  'sai gon': 79,
  'binh duong': 79,
  'ba ria vung tau': 79,
  'ba ria - vung tau': 79,
  'vung tau': 79,
  'tay ninh': 80,
  'long an': 80,
  'dong thap': 82,
  'tien giang': 82,
  'vinh long': 86,
  'ben tre': 86,
  'tra vinh': 86,
  'an giang': 91,
  'kien giang': 91,
  'phu quoc': 91,
  'rach gia': 91,
  'can tho': 92,
  'hau giang': 92,
  'soc trang': 92,
  'ca mau': 96,
  'bac lieu': 96,
};

const normalizeProvinceKey = (raw: string): string =>
  removeVietnameseTones(raw)
    .replace(/^(tinh|thanh pho|tp\.?)\s+/i, '')
    .trim();

export const resolveProvince34 = (cityOrLegacy?: string): VietnamProvince34 | undefined => {
  if (!cityOrLegacy?.trim()) return undefined;
  const key = normalizeProvinceKey(cityOrLegacy);
  const direct = VIETNAM_34_PROVINCES.find((p) => normalizeProvinceKey(p.name) === key);
  if (direct) return direct;

  const mappedCode = LEGACY_CITY_TO_PROVINCE_CODE[key];
  if (mappedCode) {
    return VIETNAM_34_PROVINCES.find((p) => p.code === mappedCode);
  }
  return undefined;
};

export const getProvince34Options = (): string[] => VIETNAM_34_PROVINCES.map((p) => p.name);

export const getDefaultPostalCode = (city: string): string =>
  resolveProvince34(city)?.postalCode || '';

export const getFallbackWardsForProvince = (city: string): string[] =>
  resolveProvince34(city)?.fallbackWards || [];

const wardCacheByProvinceCode = new Map<number, string[]>();

/** Fetches all official 2-tier Wards/Communes/Special Zones for one of the 34 provinces from provinces.open-api.vn/api/v2. */
export const fetchWardsForProvince = async (cityName: string): Promise<string[]> => {
  const matched = resolveProvince34(cityName);
  if (!matched) return [];

  const cached = wardCacheByProvinceCode.get(matched.code);
  if (cached) return cached;

  try {
    const response = await fetch(`https://provinces.open-api.vn/api/v2/p/${matched.code}?depth=2`);
    if (!response.ok) {
      return matched.fallbackWards;
    }
    const data = (await response.json()) as {
      wards?: Array<{ name?: string }>;
    };
    const names = Array.isArray(data.wards)
      ? data.wards.map((w) => (w.name || '').trim()).filter(Boolean)
      : [];
    if (names.length > 0) {
      wardCacheByProvinceCode.set(matched.code, names);
      return names;
    }
  } catch {
    // Fallback to curated wards offline
  }

  return matched.fallbackWards;
};
