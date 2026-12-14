import { ActivityCatalogPage } from '../components/activity/ActivityCatalogPage';
import { SERVICES_DATA } from '../data/experiencesAndServices';

export function ServicesPage() {
  return (
    <ActivityCatalogPage
      kind="service"
      title="Dịch vụ tận nơi nâng tầm kỳ nghỉ"
      subtitle="Đặt đầu bếp riêng, nhiếp ảnh gia, spa trị liệu hoặc trang trí tiệc ngay tại chỗ ở Airbnb của bạn."
      items={SERVICES_DATA}
    />
  );
}
