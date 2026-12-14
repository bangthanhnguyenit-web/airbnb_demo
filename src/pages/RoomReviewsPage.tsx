import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Star } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { commentApi } from '../apis/commentApi';
import { roomApi } from '../apis/roomApi';
import { EmptyState } from '../components/common/EmptyState';
import { ImageWithFallback } from '../components/common/ImageWithFallback';
import {
  CommentSection,
  type CommentSortOption,
} from '../components/room/CommentSection';
import { ROUTES } from '../constants/routes';
import type { CommentItem } from '../types/comment';
import type { RoomItem } from '../types/room';

export function RoomReviewsPage() {
  const { id } = useParams<{ id: string }>();
  const roomId = Number(id);

  const [room, setRoom] = useState<RoomItem | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<CommentSortOption>('newest');

  const loadData = useCallback(async () => {
    if (!Number.isFinite(roomId)) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const [roomData, commentList] = await Promise.all([
        roomApi.getById(roomId),
        commentApi.getByRoom(roomId),
      ]);
      setRoom(roomData);
      setComments(Array.isArray(commentList) ? commentList : []);
    } catch {
      setRoom(null);
      setComments([]);
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const reloadCommentsOnly = useCallback(async () => {
    if (!Number.isFinite(roomId)) return;
    try {
      const data = await commentApi.getByRoom(roomId);
      setComments(Array.isArray(data) ? data : []);
    } catch {
      setComments([]);
    }
  }, [roomId]);

  const averageRating = useMemo(() => {
    if (comments.length === 0) return 0;
    const sum = comments.reduce((acc, item) => acc + (item.saoBinhLuan || 5), 0);
    return sum / comments.length;
  }, [comments]);

  const starCounts = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    comments.forEach((c) => {
      const score = Math.min(5, Math.max(1, Math.round(c.saoBinhLuan || 5)));
      counts[score] += 1;
    });
    return counts;
  }, [comments]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl animate-pulse space-y-6 px-4 py-10 sm:px-8">
        <div className="h-7 w-48 rounded bg-neutral-200" />
        <div className="h-36 rounded-2xl bg-neutral-200" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-32 rounded-2xl bg-neutral-200" />
          <div className="h-32 rounded-2xl bg-neutral-200" />
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Không tìm thấy phòng"
          description="Không thể tải danh sách bình luận cho phòng này."
          action={
            <Link
              to={ROUTES.ROOMS}
              className="rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Xem danh sách phòng
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <Link
        to={`/room/${room.id}`}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-600 hover:text-neutral-950"
      >
        <ArrowLeft className="h-4 w-4" />
        Quay lại trang phòng
      </Link>

      {/* Room + Overall Rating Summary Header */}
      <div className="grid gap-6 rounded-3xl border border-neutral-200 bg-white p-6 airbnb-shadow md:grid-cols-12">
        <div className="flex items-center gap-4 md:col-span-5">
          <ImageWithFallback
            src={room.hinhAnh}
            alt={room.tenPhong}
            className="h-24 w-28 shrink-0 rounded-2xl object-cover"
          />
          <div className="min-w-0">
            <h1 className="line-clamp-2 text-lg font-extrabold text-neutral-950">
              {room.tenPhong}
            </h1>
            <div className="mt-2 flex items-center gap-2 text-base font-bold text-neutral-900">
              <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
              <span>{comments.length > 0 ? averageRating.toFixed(1) : 'Mới'}</span>
              <span className="text-sm font-normal text-neutral-500">
                ({comments.length} đánh giá)
              </span>
            </div>
          </div>
        </div>

        {/* Clickable Star Breakdown */}
        <div className="space-y-1.5 md:col-span-4">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = starCounts[star];
            const pct = comments.length > 0 ? Math.round((count / comments.length) * 100) : 0;
            const active = starFilter === star;
            return (
              <button
                key={star}
                type="button"
                onClick={() => setStarFilter((prev) => (prev === star ? null : star))}
                className={`flex w-full items-center gap-2 rounded-lg px-2 py-0.5 text-xs transition ${
                  active ? 'bg-amber-50 font-bold text-amber-800' : 'hover:bg-neutral-50'
                }`}
              >
                <span className="w-8 text-left">{star} ★</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-200">
                  <div
                    className="h-full rounded-full bg-neutral-900"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-8 text-right text-neutral-500">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Sort & Filter Reset */}
        <div className="flex flex-col justify-between gap-3 md:col-span-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-neutral-700">
              Sắp xếp đánh giá
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as CommentSortOption)}
              className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="newest">Mới nhất</option>
              <option value="highest">Điểm sao cao nhất</option>
              <option value="lowest">Điểm sao thấp nhất</option>
            </select>
          </div>
          {starFilter !== null && (
            <button
              type="button"
              onClick={() => setStarFilter(null)}
              className="text-left text-xs font-bold text-[#FF385C] underline"
            >
              Đang lọc {starFilter} sao · Bỏ lọc
            </button>
          )}
        </div>
      </div>

      {/* Full Comment List (No 10-item cap) */}
      <CommentSection
        roomId={room.id}
        comments={comments}
        starFilter={starFilter}
        sortBy={sortBy}
        onCommentsUpdated={() => void reloadCommentsOnly()}
      />
    </div>
  );
}
