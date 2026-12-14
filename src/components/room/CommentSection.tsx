import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  MessageSquare,
  Pencil,
  Search,
  Send,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { commentApi } from '../../apis/commentApi';
import { useAppSelector } from '../../hooks/useAppSelector';
import type { CommentItem } from '../../types/comment';
import { formatDateDisplay, getErrorMessage } from '../../utils/format';
import { matchesVietnameseKeyword } from '../../utils/vietnamese';

export type CommentSortOption = 'newest' | 'highest' | 'lowest';

interface CommentSectionProps {
  roomId: number;
  comments: CommentItem[];
  onCommentsUpdated: () => void;
  maxVisible?: number;
  starFilter?: number | null;
  sortBy?: CommentSortOption;
}

export function CommentSection({
  roomId,
  comments,
  onCommentsUpdated,
  maxVisible,
  starFilter = null,
  sortBy = 'newest',
}: CommentSectionProps) {
  const user = useAppSelector((state) => state.auth.user);

  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editRating, setEditRating] = useState(5);

  const filteredComments = useMemo(() => {
    let result = [...comments];

    if (starFilter !== null) {
      result = result.filter((c) => (c.saoBinhLuan || 5) === starFilter);
    }

    if (searchQuery.trim()) {
      result = result.filter(
        (c) =>
          matchesVietnameseKeyword(c.noiDung || '', searchQuery) ||
          matchesVietnameseKeyword(c.tenNguoiBinhLuan || '', searchQuery),
      );
    }

    if (sortBy === 'highest') {
      result.sort((a, b) => (b.saoBinhLuan || 5) - (a.saoBinhLuan || 5));
    } else if (sortBy === 'lowest') {
      result.sort((a, b) => (a.saoBinhLuan || 5) - (b.saoBinhLuan || 5));
    } else {
      result.sort(
        (a, b) =>
          new Date(b.ngayBinhLuan).getTime() - new Date(a.ngayBinhLuan).getTime() || b.id - a.id,
      );
    }

    return result;
  }, [comments, searchQuery, starFilter, sortBy]);

  const displayedComments = useMemo(
    () => (maxVisible ? filteredComments.slice(0, maxVisible) : filteredComments),
    [filteredComments, maxVisible],
  );

  const hasMoreComments = Boolean(maxVisible && filteredComments.length > maxVisible);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('Vui lòng đăng nhập để bình luận');
      return;
    }
    if (!content.trim()) {
      toast.error('Vui lòng nhập nội dung đánh giá');
      return;
    }

    try {
      setSubmitting(true);
      await commentApi.create({
        id: 0,
        maPhong: roomId,
        maNguoiBinhLuan: user.id,
        ngayBinhLuan: new Date().toISOString(),
        noiDung: content.trim(),
        saoBinhLuan: rating,
      });
      setContent('');
      setRating(5);
      toast.success('Đã gửi đánh giá');
      onCommentsUpdated();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể gửi bình luận'));
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (comment: CommentItem) => {
    setEditingId(comment.id);
    setEditContent(comment.noiDung);
    setEditRating(comment.saoBinhLuan || 5);
  };

  const handleSaveEdit = async (comment: CommentItem) => {
    if (!user || !editContent.trim()) return;
    try {
      await commentApi.update(comment.id, {
        id: comment.id,
        maPhong: roomId,
        maNguoiBinhLuan: comment.maNguoiBinhLuan || user.id,
        ngayBinhLuan: new Date().toISOString(),
        noiDung: editContent.trim(),
        saoBinhLuan: editRating,
      });
      toast.success('Đã cập nhật đánh giá');
      setEditingId(null);
      onCommentsUpdated();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể cập nhật bình luận'));
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    try {
      await commentApi.remove(commentId);
      toast.success('Đã xóa bình luận');
      onCommentsUpdated();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể xóa bình luận'));
    }
  };

  return (
    <section className="mt-10 border-t border-neutral-200 pt-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-[#FF385C]" />
          <h2 className="text-xl font-bold text-neutral-900">
            Đánh giá từ khách ({comments.length})
          </h2>
          {maxVisible && comments.length > maxVisible && (
            <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-semibold text-neutral-600">
              Hiển thị {displayedComments.length}/{comments.length}
            </span>
          )}
        </div>

        {comments.length > 0 && (
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm trong đánh giá..."
              className="w-full rounded-full border border-neutral-300 py-1.5 pl-9 pr-4 text-xs focus:border-neutral-900 focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Add Review Form */}
      {user ? (
        <form
          onSubmit={handleSubmit}
          className="mb-8 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-neutral-800">
              Đánh giá với tư cách {user.name}
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-0.5 transition hover:scale-110"
                  aria-label={`Chọn ${star} sao`}
                >
                  <Star
                    className={`h-5 w-5 ${
                      star <= rating ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Chia sẻ trải nghiệm của bạn về chỗ ở này..."
            className="w-full rounded-xl border border-neutral-300 bg-white p-3 text-sm focus:border-[#FF385C] focus:outline-none"
          />
          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Đang gửi...' : 'Gửi bình luận'}
            </button>
          </div>
        </form>
      ) : (
        <p className="mb-6 rounded-xl bg-neutral-100 p-4 text-sm text-neutral-600">
          Đăng nhập tài khoản để viết đánh giá cho chỗ ở này.
        </p>
      )}

      {/* Review List */}
      {displayedComments.length === 0 ? (
        <p className="text-sm text-neutral-500">
          {comments.length === 0
            ? 'Chưa có đánh giá nào cho phòng này.'
            : 'Không tìm thấy đánh giá khớp điều kiện lọc.'}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {displayedComments.map((comment) => {
            const authorName =
              comment.tenNguoiBinhLuan ||
              (comment.maNguoiBinhLuan ? `Người dùng #${comment.maNguoiBinhLuan}` : 'Khách');
            const isOwner = Boolean(
              user &&
                ((comment.maNguoiBinhLuan && comment.maNguoiBinhLuan === user.id) ||
                  comment.tenNguoiBinhLuan === user.name),
            );
            const canDelete = Boolean(
              user && (user.role?.toUpperCase() === 'ADMIN' || isOwner),
            );
            const isEditing = editingId === comment.id;

            return (
              <div
                key={comment.id}
                className="min-w-0 overflow-hidden rounded-2xl border border-neutral-200 bg-white p-4 airbnb-card-shadow"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {comment.avatar ? (
                      <img
                        src={comment.avatar}
                        alt={authorName}
                        className="h-10 w-10 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-sm font-bold text-rose-700">
                        {authorName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate text-sm font-bold text-neutral-900">{authorName}</h4>
                      <p className="text-xs text-neutral-500">
                        {formatDateDisplay(comment.ngayBinhLuan)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {comment.saoBinhLuan || 5}
                    </span>
                    {isOwner && !isEditing && (
                      <button
                        type="button"
                        onClick={() => startEdit(comment)}
                        className="rounded-lg p-1 text-neutral-400 transition hover:bg-blue-50 hover:text-blue-600"
                        title="Sửa bình luận"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}
                    {canDelete && !isEditing && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(comment.id)}
                        className="rounded-lg p-1 text-neutral-400 transition hover:bg-rose-50 hover:text-rose-600"
                        title="Xóa bình luận"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="mt-3 space-y-2.5">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setEditRating(star)}
                          className="p-0.5"
                        >
                          <Star
                            className={`h-4 w-4 ${
                              star <= editRating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-neutral-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={2}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="w-full rounded-xl border border-neutral-300 p-2.5 text-sm focus:border-[#FF385C] focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 px-3 py-1 text-xs font-semibold"
                      >
                        <X className="h-3.5 w-3.5" /> Hủy
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveEdit(comment)}
                        className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-3 py-1 text-xs font-semibold text-white"
                      >
                        <Check className="h-3.5 w-3.5" /> Lưu
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 line-clamp-6 whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-neutral-700">
                    {comment.noiDung}
                  </p>
                )}
              </div>
            );
          })}
          </div>

          {hasMoreComments && (
            <div className="mt-7 flex justify-start">
              <Link
                to={`/room/${roomId}/reviews`}
                className="inline-flex items-center gap-2 rounded-xl border border-neutral-900 bg-white px-6 py-3 text-sm font-bold text-neutral-900 transition hover:bg-neutral-900 hover:text-white"
              >
                Hiển thị tất cả {comments.length} đánh giá
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </>
      )}
    </section>
  );
}
