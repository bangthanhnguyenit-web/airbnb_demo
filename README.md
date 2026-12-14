# Airbnb Clone — Dự án cuối khóa BCFE (CyberSoft)

Ứng dụng Front-End Airbnb được xây dựng bằng **React 18 + TypeScript + Vite + Tailwind CSS + Redux Toolkit**, kết nối trực tiếp với Swagger Backend của CyberSoft Academy.

## Cấu hình Token CyberSoft

Backend Swagger (`https://airbnbnew.cybersoft.edu.vn/swagger/index.html`) yêu cầu header `tokenCybersoft` ở mọi request.

1. Sao chép `.env.example` thành `.env` (đã tạo sẵn `.env`):
   ```env
   VITE_API_BASE_URL=https://airbnbnew.cybersoft.edu.vn
   VITE_CYBERSOFT_TOKEN=your_cybersoft_token_here
   ```
2. Hoặc bấm nút **Token API** ngay trên thanh Header của ứng dụng để dán `tokenCybersoft` trực tiếp (lưu vào `localStorage`).

## Chạy dự án

```bash
npm install
npm run dev
```

## Build & Kiểm tra chất lượng

```bash
npm run build
npm run lint
```

## Các chức năng chính

- **Trang chủ (`/`)**: Tìm kiếm theo địa điểm/ngày/số khách, hiển thị điểm đến nổi bật (`/api/vi-tri/phan-trang-tim-kiem`), danh sách phòng yêu thích (`/api/phong-thue/phan-trang-tim-kiem`).
- **Danh sách phòng (`/rooms`, `/rooms/:locationId`)**: Lọc theo vị trí, số khách, giá tối đa, tiện nghi, tìm kiếm theo từ khóa, chế độ xem bản đồ.
- **Chi tiết phòng (`/room/:id`)**: Thông tin phòng, tiện nghi, kiểm tra trùng lịch đặt phòng trên FE trước khi đặt (`/api/dat-phong`), bình luận & đánh giá sao (`/api/binh-luan`).
- **Xác thực (`/login`, `/register`)**: Đăng nhập / Đăng ký với validation đầy đủ.
- **Hồ sơ cá nhân (`/profile`)**: Xem & cập nhật thông tin, upload avatar, xem/hủy phòng đã đặt.
- **Danh sách yêu thích (`/wishlist`)**: Lưu phòng yêu thích đồng bộ qua Redux + `localStorage`.
- **Trang quản trị Admin (`/admin`)**: Dashboard thống kê + CRUD Người dùng, Vị trí, Phòng thuê (kèm upload ảnh) và Đặt phòng.

