import type { AmenityMeta } from '../../utils/amenities';

export function AmenityBadge({ amenity }: { amenity: AmenityMeta }) {
  const Icon = amenity.icon;
  return (
    <div className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/60 px-3.5 py-2.5 text-sm text-neutral-800">
      <Icon className="h-4 w-4 shrink-0 text-neutral-700" />
      <span>{amenity.label}</span>
    </div>
  );
}
