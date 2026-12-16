import type { LocationItem } from '../types/location';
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

export interface DistrictEntry {
  name: string;
  wards?: string[];
}

export interface ProvinceEntry {
  name: string;
  postalCode?: string;
  districts: DistrictEntry[];
}

const DEFAULT_WARDS = [
  'Phường Trung Tâm',
  'Phường 1',
  'Phường 2',
  'Phường 3',
  'Thị trấn Trung Tâm',
];

export const VIETNAM_PROVINCES: ProvinceEntry[] = [
  {
    name: 'Hồ Chí Minh',
    postalCode: '700000',
    districts: [
      {
        name: 'Quận 1',
        wards: [
          'Phường Bến Nghé',
          'Phường Bến Thành',
          'Phường Đa Kao',
          'Phường Tân Định',
          'Phường Phạm Ngũ Lão',
          'Phường Nguyễn Thái Bình',
          'Phường Nguyễn Cư Trinh',
          'Phường Cầu Ông Lãnh',
          'Phường Cô Giang',
          'Phường Cầu Kho',
        ],
      },
      {
        name: 'Quận 2',
        wards: [
          'Phường Thảo Điền',
          'Phường An Phú',
          'Phường An Khánh',
          'Phường Bình An',
          'Phường Bình Trưng Đông',
          'Phường Bình Trưng Tây',
          'Phường Cát Lái',
          'Phường Thạnh Mỹ Lợi',
        ],
      },
      {
        name: 'Quận 3',
        wards: [
          'Phường Võ Thị Sáu',
          'Phường 1',
          'Phường 2',
          'Phường 3',
          'Phường 4',
          'Phường 5',
          'Phường 9',
          'Phường 10',
          'Phường 11',
          'Phường 12',
          'Phường 13',
          'Phường 14',
        ],
      },
      {
        name: 'Quận 4',
        wards: ['Phường 1', 'Phường 2', 'Phường 3', 'Phường 4', 'Phường 6', 'Phường 8', 'Phường 9', 'Phường 13', 'Phường 16', 'Phường 18'],
      },
      {
        name: 'Quận 5',
        wards: ['Phường 1', 'Phường 2', 'Phường 4', 'Phường 5', 'Phường 7', 'Phường 9', 'Phường 11', 'Phường 12', 'Phường 14'],
      },
      {
        name: 'Quận 7',
        wards: [
          'Phường Tân Phong',
          'Phường Tân Phú',
          'Phường Phú Mỹ',
          'Phường Tân Quy',
          'Phường Tân Hưng',
          'Phường Tân Kiểng',
          'Phường Tân Thuận Đông',
          'Phường Tân Thuận Tây',
          'Phường Bình Thuận',
        ],
      },
      {
        name: 'Quận 10',
        wards: ['Phường 1', 'Phường 2', 'Phường 4', 'Phường 6', 'Phường 8', 'Phường 10', 'Phường 12', 'Phường 13', 'Phường 14', 'Phường 15'],
      },
      {
        name: 'Bình Thạnh',
        wards: ['Phường 1', 'Phường 2', 'Phường 3', 'Phường 11', 'Phường 13', 'Phường 14', 'Phường 17', 'Phường 19', 'Phường 21', 'Phường 22', 'Phường 25', 'Phường 26'],
      },
      {
        name: 'Phú Nhuận',
        wards: ['Phường 1', 'Phường 2', 'Phường 3', 'Phường 4', 'Phường 5', 'Phường 7', 'Phường 8', 'Phường 9', 'Phường 10', 'Phường 11', 'Phường 15', 'Phường 17'],
      },
      {
        name: 'Tân Bình',
        wards: ['Phường 1', 'Phường 2', 'Phường 4', 'Phường 6', 'Phường 10', 'Phường 11', 'Phường 12', 'Phường 13', 'Phường 14', 'Phường 15'],
      },
      {
        name: 'Tân Phú',
        wards: [
          'Phường Tân Sơn Nhì',
          'Phường Tây Thạnh',
          'Phường Sơn Kỳ',
          'Phường Tân Quý',
          'Phường Tân Thành',
          'Phường Phú Thọ Hòa',
          'Phường Phú Thạnh',
          'Phường Phú Trung',
          'Phường Hòa Thạnh',
          'Phường Hiệp Tân',
          'Phường Tân Thới Hòa',
        ],
      },
      {
        name: 'Bình Tân',
        wards: [
          'Phường Bình Hưng Hòa',
          'Phường Bình Hưng Hòa A',
          'Phường Bình Hưng Hòa B',
          'Phường Bình Trị Đông',
          'Phường Bình Trị Đông A',
          'Phường Bình Trị Đông B',
          'Phường Tân Tạo',
          'Phường Tân Tạo A',
          'Phường An Lạc',
          'Phường An Lạc A',
        ],
      },
      {
        name: 'Gò Vấp',
        wards: ['Phường 1', 'Phường 3', 'Phường 5', 'Phường 6', 'Phường 7', 'Phường 10', 'Phường 11', 'Phường 12', 'Phường 14', 'Phường 16', 'Phường 17'],
      },
      {
        name: 'TP. Thủ Đức',
        wards: [
          'Phường Thảo Điền',
          'Phường An Phú',
          'Phường Linh Trung',
          'Phường Linh Chiểu',
          'Phường Hiệp Bình Chánh',
          'Phường Hiệp Bình Phước',
          'Phường Phước Long A',
          'Phường Phước Long B',
          'Phường Long Thạnh Mỹ',
        ],
      },
      { name: 'Quận 6', wards: DEFAULT_WARDS },
      { name: 'Quận 8', wards: DEFAULT_WARDS },
      { name: 'Quận 11', wards: DEFAULT_WARDS },
      { name: 'Quận 12', wards: DEFAULT_WARDS },
      { name: 'Huyện Bình Chánh', wards: ['Thị trấn Tân Túc', 'Xã Bình Hưng', 'Xã Vĩnh Lộc A', 'Xã Vĩnh Lộc B', 'Xã Phong Phú'] },
      { name: 'Huyện Nhà Bè', wards: ['Thị trấn Nhà Bè', 'Xã Phước Kiển', 'Xã Nhơn Đức', 'Xã Phú Xuân'] },
      { name: 'Huyện Cần Giờ', wards: ['Thị trấn Cần Thạnh', 'Xã Long Hòa', 'Xã Cần Thạnh', 'Xã Bình Khánh'] },
    ],
  },
  {
    name: 'Hà Nội',
    postalCode: '100000',
    districts: [
      {
        name: 'Hoàn Kiếm',
        wards: [
          'Phường Hàng Bạc',
          'Phường Hàng Bồ',
          'Phường Hàng Buồm',
          'Phường Hàng Đào',
          'Phường Hàng Gai',
          'Phường Hàng Trống',
          'Phường Tràng Tiền',
          'Phường Lý Thái Tổ',
          'Phường Cửa Nam',
          'Phường Phan Chu Trinh',
        ],
      },
      {
        name: 'Ba Đình',
        wards: [
          'Phường Điện Biên',
          'Phường Đội Cấn',
          'Phường Kim Mã',
          'Phường Giảng Võ',
          'Phường Ngọc Hà',
          'Phường Liễu Giai',
          'Phường Quán Thánh',
          'Phường Trúc Bạch',
          'Phường Thành Công',
        ],
      },
      {
        name: 'Quận ba đình',
        wards: [
          'Phường Điện Biên',
          'Phường Kim Mã',
          'Phường Giảng Võ',
          'Phường Trúc Bạch',
          'Phường Ngọc Hà',
        ],
      },
      {
        name: 'Tây Hồ',
        wards: [
          'Phường Quảng An',
          'Phường Xuân La',
          'Phường Nhật Tân',
          'Phường Thụy Khuê',
          'Phường Bưởi',
          'Phường Yên Phụ',
          'Phường Tứ Liên',
          'Phường Phú Thượng',
        ],
      },
      {
        name: 'Đống Đa',
        wards: ['Phường Láng Hạ', 'Phường Ô Chợ Dừa', 'Phường Quang Trung', 'Phường Trung Liệt', 'Phường Cát Linh', 'Phường Quốc Tử Giám'],
      },
      {
        name: 'Hai Bà Trưng',
        wards: ['Phường Bách Khoa', 'Phường Lê Đại Hành', 'Phường Phố Huế', 'Phường Minh Khai', 'Phường Vĩnh Tuy', 'Phường Bạch Mai'],
      },
      {
        name: 'Cầu Giấy',
        wards: ['Phường Dịch Vọng', 'Phường Dịch Vọng Hậu', 'Phường Trung Hòa', 'Phường Yên Hòa', 'Phường Nghĩa Tân', 'Phường Quan Hoa'],
      },
      { name: 'Thanh Xuân', wards: ['Phường Nhân Chính', 'Phường Thanh Xuân Trung', 'Phường Khương Trung', 'Phường Thượng Đình'] },
      { name: 'Nam Từ Liêm', wards: ['Phường Mỹ Đình 1', 'Phường Mỹ Đình 2', 'Phường Mễ Trì', 'Phường Tây Mỗ'] },
      { name: 'Long Biên', wards: ['Phường Bồ Đề', 'Phường Ngọc Lâm', 'Phường Việt Hưng', 'Phường Giang Biên'] },
      { name: 'Hà Đông', wards: ['Phường Văn Quán', 'Phường Mộ Lao', 'Phường Dương Nội', 'Phường Hà Cầu'] },
      { name: 'Sóc Sơn', wards: ['Xã Minh Phú', 'Xã Hiền Ninh', 'Xã Quang Tiến', 'Thị trấn Sóc Sơn'] },
    ],
  },
  {
    name: 'Đà Nẵng',
    postalCode: '550000',
    districts: [
      {
        name: 'Hải Châu',
        wards: ['Phường Hải Châu', 'Phường Thạch Thang', 'Phường Phước Ninh', 'Phường Hòa Thuận Đông', 'Phường Thuận Phước', 'Phường Bình Hiên'],
      },
      {
        name: 'Sơn Trà',
        wards: ['Phường An Hải Bắc', 'Phường An Hải Tây', 'Phường An Hải Nam', 'Phường Phước Mỹ', 'Phường Mân Thái', 'Phường Thọ Quang'],
      },
      {
        name: 'Ngũ Hành Sơn',
        wards: ['Phường Mỹ An', 'Phường Khuê Mỹ', 'Phường Hòa Hải', 'Phường Hòa Quý'],
      },
      { name: 'Thanh Khê', wards: ['Phường Thanh Khê Đông', 'Phường Thanh Khê Tây', 'Phường Thạc Gián', 'Phường Vĩnh Trung'] },
      { name: 'Liên Chiểu', wards: ['Phường Hòa Khánh Bắc', 'Phường Hòa Khánh Nam', 'Phường Hòa Minh'] },
      { name: 'Cẩm Lệ', wards: ['Phường Khuê Trung', 'Phường Hòa Xuân', 'Phường Hòa Thọ Đông'] },
    ],
  },
  {
    name: 'Cần Thơ',
    postalCode: '900000',
    districts: [
      {
        name: 'Cái Răng',
        wards: ['Phường Lê Bình', 'Phường Hưng Phú', 'Phường Hưng Thạnh', 'Phường Thường Thạnh', 'Phường Ba Láng', 'Phường Tân Phú'],
      },
      {
        name: 'Ninh Kiều',
        wards: ['Phường Tân An', 'Phường An Khánh', 'Phường Xuân Khánh', 'Phường Hưng Lợi', 'Phường An Hòa', 'Phường Cái Khế'],
      },
      { name: 'Bình Thủy', wards: ['Phường Bình Thủy', 'Phường An Thới', 'Phường Trà Nóc', 'Phường Long Tuyền'] },
      { name: 'Ô Môn', wards: ['Phường Châu Văn Liêm', 'Phường Thới An', 'Phường Phước Thới'] },
      { name: 'Phong Điền', wards: ['Thị trấn Phong Điền', 'Xã Mỹ Khánh', 'Xã Nhơn Ái'] },
    ],
  },
  {
    name: 'Nha Trang',
    postalCode: '650000',
    districts: [
      {
        name: 'Hòn Rùa',
        wards: ['Phường Vĩnh Hải', 'Phường Vĩnh Phước', 'Phường Vĩnh Hòa', 'Phường Lộc Thọ'],
      },
      {
        name: 'TP. Nha Trang',
        wards: ['Phường Lộc Thọ', 'Phường Tân Lập', 'Phường Phước Tiến', 'Phường Vĩnh Hải', 'Phường Vĩnh Nguyên', 'Phường Vĩnh Hòa'],
      },
      { name: 'Cam Ranh', wards: ['Phường Cam Nghĩa', 'Phường Ba Ngòi', 'Xã Cam Hải Đông'] },
    ],
  },
  {
    name: 'Phú Quốc',
    postalCode: '920000',
    districts: [
      {
        name: 'Hòn Tằm',
        wards: ['Phường Dương Đông', 'Phường An Thới', 'Xã Dương Tơ', 'Xã Gành Dầu'],
      },
      {
        name: 'TP. Phú Quốc',
        wards: ['Phường Dương Đông', 'Phường An Thới', 'Xã Dương Tơ', 'Xã Cửa Dương', 'Xã Hàm Ninh', 'Xã Gành Dầu'],
      },
    ],
  },
  {
    name: 'Đà Lạt',
    postalCode: '670000',
    districts: [
      {
        name: 'Langbiang',
        wards: ['Phường 1', 'Phường 2', 'Phường 3', 'Phường 4', 'Phường 8', 'Phường 10', 'Thị trấn Lạc Dương'],
      },
      {
        name: 'TP. Đà Lạt',
        wards: ['Phường 1', 'Phường 2', 'Phường 3', 'Phường 4', 'Phường 5', 'Phường 6', 'Phường 8', 'Phường 9', 'Phường 10', 'Xã Xuân Thọ'],
      },
    ],
  },
  {
    name: 'Phan Thiết',
    postalCode: '800000',
    districts: [
      {
        name: 'Mũi Né',
        wards: ['Phường Mũi Né', 'Phường Hàm Tiến', 'Phường Phú Thủy', 'Phường Hưng Long'],
      },
      {
        name: 'TP. Phan Thiết',
        wards: ['Phường Phú Thủy', 'Phường Hàm Tiến', 'Phường Mũi Né', 'Phường Bình Hưng', 'Xã Tiến Thành'],
      },
    ],
  },
  {
    name: 'Quảng Ninh',
    postalCode: '200000',
    districts: [
      { name: 'TP. Hạ Long', wards: ['Phường Bãi Cháy', 'Phường Hùng Thắng', 'Phường Hồng Hải', 'Phường Tuần Châu', 'Phường Bạch Đằng'] },
      { name: 'TP. Móng Cái', wards: ['Phường Trần Phú', 'Phường Hải Hòa', 'Phường Trà Cổ'] },
      { name: 'Huyện Vân Đồn', wards: ['Thị trấn Cái Rồng', 'Xã Hạ Long', 'Xã Quan Lạn'] },
    ],
  },
  {
    name: 'Thừa Thiên Huế',
    postalCode: '530000',
    districts: [
      { name: 'TP. Huế', wards: ['Phường Phú Hội', 'Phường Vĩnh Ninh', 'Phường Thuận Hòa', 'Phường Hương Sơ', 'Phường Thủy Xuân'] },
      { name: 'Huyện Phú Lộc', wards: ['Thị trấn Lăng Cô', 'Thị trấn Phú Lộc', 'Xã Lộc Vĩnh'] },
    ],
  },
  {
    name: 'Quảng Nam',
    postalCode: '560000',
    districts: [
      { name: 'TP. Hội An', wards: ['Phường Minh An', 'Phường Cẩm Phô', 'Phường Sơn Phong', 'Phường Cẩm An', 'Phường Cửa Đại', 'Xã Cẩm Thanh'] },
      { name: 'TP. Tam Kỳ', wards: ['Phường An Mỹ', 'Phường Tân Thạnh', 'Xã Tam Thanh'] },
    ],
  },
  {
    name: 'Bà Rịa - Vũng Tàu',
    postalCode: '790000',
    districts: [
      { name: 'TP. Vũng Tàu', wards: ['Phường Thắng Tam', 'Phường 1', 'Phường 2', 'Phường 3', 'Phường 8', 'Phường Nguyễn An Ninh'] },
      { name: 'Huyện Xuyên Mộc', wards: ['Thị trấn Phước Bửu', 'Xã Phước Thuận', 'Xã Bình Châu'] },
      { name: 'Huyện Côn Đảo', wards: ['Khu dân cư số 5', 'Khu dân cư số 7'] },
    ],
  },
  {
    name: 'Hải Phòng',
    postalCode: '180000',
    districts: [
      { name: 'Quận Hồng Bàng', wards: ['Phường Hoàng Văn Thụ', 'Phường Minh Khai', 'Phường Phan Bội Châu'] },
      { name: 'Quận Ngô Quyền', wards: ['Phường Máy Tơ', 'Phường Lạch Tray', 'Phường Cầu Đất'] },
      { name: 'Huyện Cát Hải', wards: ['Thị trấn Cát Bà', 'Xã Trân Châu', 'Xã Hiền Hào'] },
    ],
  },
  {
    name: 'Khánh Hòa',
    postalCode: '650000',
    districts: [
      { name: 'TP. Nha Trang', wards: ['Phường Lộc Thọ', 'Phường Vĩnh Hải', 'Phường Vĩnh Hòa', 'Phường Tân Lập'] },
      { name: 'TP. Cam Ranh', wards: ['Phường Cam Nghĩa', 'Xã Cam Lập', 'Xã Cam Bình'] },
    ],
  },
  {
    name: 'Lâm Đồng',
    postalCode: '670000',
    districts: [
      { name: 'TP. Đà Lạt', wards: ['Phường 1', 'Phường 2', 'Phường 3', 'Phường 4', 'Phường 10'] },
      { name: 'TP. Bảo Lộc', wards: ['Phường 1', 'Phường 2', 'Phường B\'Lao', 'Xã Đam B\'ri'] },
    ],
  },
  {
    name: 'Kiên Giang',
    postalCode: '920000',
    districts: [
      { name: 'TP. Phú Quốc', wards: ['Phường Dương Đông', 'Phường An Thới', 'Xã Dương Tơ', 'Xã Gành Dầu'] },
      { name: 'TP. Rạch Giá', wards: ['Phường Vĩnh Thanh Vân', 'Phường An Hòa', 'Phường Vĩnh Lạc'] },
    ],
  },
  {
    name: 'Bình Thuận',
    postalCode: '800000',
    districts: [
      { name: 'TP. Phan Thiết', wards: ['Phường Mũi Né', 'Phường Hàm Tiến', 'Phường Phú Thủy'] },
      { name: 'Huyện Tuy Phong', wards: ['Thị trấn Liên Hương', 'Xã Vĩnh Tân', 'Xã Bình Thạnh'] },
    ],
  },
  {
    name: 'Bình Dương',
    postalCode: '820000',
    districts: [
      { name: 'TP. Thủ Dầu Một', wards: ['Phường Phú Cường', 'Phường Hiệp Thành', 'Phường Chánh Nghĩa'] },
      { name: 'TP. Thuận An', wards: ['Phường Lái Thiêu', 'Phường Thuận Giao', 'Phường An Phú'] },
      { name: 'TP. Dĩ An', wards: ['Phường Dĩ An', 'Phường Đông Hòa', 'Phường Tân Đông Hiệp'] },
    ],
  },
  {
    name: 'Đồng Nai',
    postalCode: '810000',
    districts: [
      { name: 'TP. Biên Hòa', wards: ['Phường Quyết Thắng', 'Phường Thống Nhất', 'Phường Tân Hiệp', 'Phường Trảng Dài'] },
      { name: 'TP. Long Khánh', wards: ['Phường Xuân An', 'Phường Xuân Trung'] },
    ],
  },
  {
    name: 'Lào Cai',
    postalCode: '330000',
    districts: [
      { name: 'TX. Sa Pa', wards: ['Phường Sa Pa', 'Phường Cầu Mây', 'Phường Hàm Rồng', 'Xã Tả Van', 'Xã Mường Hoa'] },
      { name: 'TP. Lào Cai', wards: ['Phường Cốc Lếu', 'Phường Kim Tân', 'Phường Duyên Hải'] },
    ],
  },
  {
    name: 'Ninh Bình',
    postalCode: '430000',
    districts: [
      { name: 'TP. Ninh Bình', wards: ['Phường Đông Thành', 'Phường Tân Thành', 'Xã Ninh Nhất'] },
      { name: 'Huyện Hoa Lư', wards: ['Thị trấn Thiên Tôn', 'Xã Ninh Hải', 'Xã Ninh Xuân'] },
    ],
  },
  {
    name: 'Bình Định',
    postalCode: '590000',
    districts: [
      { name: 'TP. Quy Nhơn', wards: ['Phường Lê Hồng Phong', 'Phường Nguyễn Văn Cừ', 'Phường Ghềnh Ráng', 'Xã Nhơn Lý'] },
    ],
  },
  {
    name: 'Phú Yên',
    postalCode: '620000',
    districts: [
      { name: 'TP. Tuy Hòa', wards: ['Phường 1', 'Phường 5', 'Phường 7', 'Phường Phú Đông', 'Xã An Phú'] },
    ],
  },
];

const EXTRA_VIETNAM_PROVINCE_NAMES = [
  'An Giang',
  'Bắc Giang',
  'Bắc Kạn',
  'Bạc Liêu',
  'Bắc Ninh',
  'Bến Tre',
  'Bình Phước',
  'Cà Mau',
  'Cao Bằng',
  'Đắk Lắk',
  'Đắk Nông',
  'Điện Biên',
  'Đồng Tháp',
  'Gia Lai',
  'Hà Giang',
  'Hà Nam',
  'Hà Tĩnh',
  'Hải Dương',
  'Hậu Giang',
  'Hòa Bình',
  'Hưng Yên',
  'Kon Tum',
  'Lai Châu',
  'Lạng Sơn',
  'Long An',
  'Nam Định',
  'Nghệ An',
  'Ninh Thuận',
  'Phú Thọ',
  'Quảng Bình',
  'Quảng Ngãi',
  'Quảng Trị',
  'Sóc Trăng',
  'Sơn La',
  'Tây Ninh',
  'Thái Bình',
  'Thái Nguyên',
  'Thanh Hóa',
  'Tiền Giang',
  'Trà Vinh',
  'Tuyên Quang',
  'Vĩnh Long',
  'Vĩnh Phúc',
  'Yên Bái',
];

const ALL_PROVINCES: ProvinceEntry[] = [
  ...VIETNAM_PROVINCES,
  ...EXTRA_VIETNAM_PROVINCE_NAMES.map((name) => ({
    name,
    districts: [{ name: `TP. ${name}`, wards: DEFAULT_WARDS }],
  })),
];

const sameName = (a: string, b: string): boolean =>
  removeVietnameseTones(a) === removeVietnameseTones(b);

const dedupeStrings = (items: string[]): string[] => {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of items) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = removeVietnameseTones(trimmed);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
};

/** Returns list of Province/City options combining API locations and all 63 Vietnam provinces. */
export const getProvinceOptions = (locations: LocationItem[], currentCity?: string): string[] => {
  const apiCities = locations.map((loc) => loc.tinhThanh).filter(Boolean);
  const presetCities = ALL_PROVINCES.map((p) => p.name);
  return dedupeStrings([...apiCities, ...presetCities, currentCity || '']);
};

/** Returns default postal code for a Vietnamese province/city if known. */
export const getDefaultPostalCode = (city: string): string => {
  const matched = ALL_PROVINCES.find((p) => sameName(p.name, city));
  return matched?.postalCode || '';
};

/** Returns District options for a selected city, merging CyberSoft locations and curated districts. */
export const getDistrictOptions = (
  city: string,
  locations: LocationItem[],
  currentDistrict?: string,
): string[] => {
  const apiDistricts = locations
    .filter((loc) => sameName(loc.tinhThanh, city))
    .map((loc) => loc.tenViTri)
    .filter(Boolean);
  const matchedProvince = ALL_PROVINCES.find((p) => sameName(p.name, city));
  const presetDistricts = matchedProvince ? matchedProvince.districts.map((d) => d.name) : [];
  return dedupeStrings([...apiDistricts, ...presetDistricts, currentDistrict || '']);
};

/** Returns Ward options for a selected city and district. */
export const getWardOptions = (
  city: string,
  district: string,
  currentWard?: string,
): string[] => {
  const matchedProvince = ALL_PROVINCES.find((p) => sameName(p.name, city));
  const matchedDistrict = matchedProvince?.districts.find((d) => sameName(d.name, district));
  const presetWards = matchedDistrict?.wards || [];
  return dedupeStrings([...presetWards, currentWard || '']);
};
