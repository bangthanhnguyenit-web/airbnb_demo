import { useMemo } from 'react';
import { ActivityCatalogPage } from '../components/activity/ActivityCatalogPage';
import { EXPERIENCES_DATA } from '../data/experiencesAndServices';
import { storage } from '../utils/storage';

export function ExperiencesPage() {
  const items = useMemo(() => {
    const hostExperiences = storage
      .getHostActivities()
      .filter((item) => item.kind === 'experience' && item.status !== 'hidden');
    return [...hostExperiences, ...EXPERIENCES_DATA];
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
