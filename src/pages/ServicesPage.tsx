import { useMemo } from 'react';
import { ActivityCatalogPage } from '../components/activity/ActivityCatalogPage';
import { SERVICES_DATA } from '../data/experiencesAndServices';
import { storage } from '../utils/storage';

export function ServicesPage() {
  const items = useMemo(() => {
    const hostServices = storage
      .getHostActivities()
      .filter((item) => item.kind === 'service' && item.status !== 'hidden');
    return [...hostServices, ...SERVICES_DATA];
  }, []);

  return (
    <ActivityCatalogPage
      kind="service"
      title="Dịch vụ tận nơi nâng tầm kỳ nghỉ"
      subtitle="Đặt đầu bếp riêng, nhiếp ảnh gia, spa trị liệu hoặc trang trí tiệc ngay tại chỗ ở Airbnb của bạn."
      items={items}
    />
  );
}
