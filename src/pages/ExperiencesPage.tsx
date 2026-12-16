import { useEffect, useState } from 'react';
import { ActivityCatalogPage } from '../components/activity/ActivityCatalogPage';
import { EXPERIENCES_DATA } from '../data/experiencesAndServices';
import type { ActivityItem } from '../types/activity';
import { HOST_CONTENT_CHANGED_EVENT, storage } from '../utils/storage';

const loadExperiences = (): ActivityItem[] => {
  const hostExperiences = storage
    .getHostActivities()
    .filter(
      (item) =>
        item.kind === 'experience' &&
        item.status !== 'hidden' &&
        storage.isHostUserApproved(item.hostUserId),
    );
  return [...hostExperiences, ...EXPERIENCES_DATA];
};

export function ExperiencesPage() {
  const [items, setItems] = useState<ActivityItem[]>(loadExperiences);

  useEffect(() => {
    const refresh = () => setItems(loadExperiences());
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
      kind="experience"
      title="Trải nghiệm độc đáo cùng người bản địa"
      subtitle="Các hoạt động văn hóa, ẩm thực, nghệ thuật và khám phá ngoài trời được tuyển chọn bởi Airbnb Originals."
      items={items}
    />
  );
}
