import { ActivityCatalogPage } from '../components/activity/ActivityCatalogPage';
import { EXPERIENCES_DATA } from '../data/experiencesAndServices';

export function ExperiencesPage() {
  return (
    <ActivityCatalogPage
      kind="experience"
      title="Trải nghiệm độc đáo cùng người bản địa"
      subtitle="Các hoạt động văn hóa, ẩm thực, nghệ thuật và khám phá ngoài trời được tuyển chọn bởi Airbnb Originals."
      items={EXPERIENCES_DATA}
    />
  );
}
