import { useEffect, useState } from 'react';
import { ActivityCatalogPage } from '../components/activity/ActivityCatalogPage';
import { SERVICES_DATA } from '../data/experiencesAndServices';
import type { ActivityItem } from '../types/activity';
import { HOST_CONTENT_CHANGED_EVENT, storage } from '../utils/storage';

const loadServices = (): ActivityItem[] => {
  const hostServices = storage
    .getHostActivities()
    .filter(
      (item) =>
        item.kind === 'service' &&
        item.status !== 'hidden' &&
        storage.isHostUserApproved(item.hostUserId),
    );
  return [...hostServices, ...SERVICES_DATA];
};

export function ServicesPage() {
  const [items, setItems] = useState<ActivityItem[]>(loadServices);

  useEffect(() => {
    const refresh = () => setItems(loadServices());
    window.addEventListener(HOST_CONTENT_CHANGED_EVENT, refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener(HOST_CONTENT_CHANGED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
    };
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
