import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ImagePlus,
  MessageSquare,
  PlayCircle,
  Star,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import axiosClient from '../../api/axiosClient';
import { compressImageClient } from '../../utils/imageCompression';

const RATING_LABELS = {
  1: 'Tệ',
  2: 'Tạm được',
  3: 'Tốt',
  4: 'Rất tốt',
  5: 'Tuyệt vời ⭐',
};

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_SIZE_BYTES = 25 * 1024 * 1024;

const FoodReviewsSection = ({ foodId, ratingCount, user, reviews, onReviewsRefresh }) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [replyContent, setReplyContent] = useState({});
  const [canReview, setCanReview] = useState(false);
  const [cantReviewMessage, setCantReviewMessage] = useState('');
  const [draftReviewId, setDraftReviewId] = useState(null);
  const [hoverRating, setHoverRating] = useState(0);
  const [mediaFiles, setMediaFiles] = useState([]);
  const [mediaPreviews, setMediaPreviews] = useState([]);
  const [previewMediaModal, setPreviewMediaModal] = useState(null);

  useEffect(() => {
    if (!user || user.role === 'admin') return undefined;
    const controller = new AbortController();

    const checkReviewEligibility = async () => {
      try {
        const res = await axiosClient.get(`/foods/${foodId}/can-review`, { signal: controller.signal });
        setCanReview(res.data.canReview);
        setCantReviewMessage(res.data.message || '');
      } catch (error) {
        if (error.name !== 'CanceledError' && error.code !== 'ERR_CANCELED') {
          console.error('Error checking review eligibility:', error);
        }
      }
    };
    checkReviewEligibility();

    return () => controller.abort();
  }, [foodId, user]);

  const submitStarRating = async (star) => {
    setRating(star);
    try {
      if (draftReviewId) {
        await axiosClient.put(`/foods/${foodId}/reviews/${draftReviewId}`, { rating: star });
      } else {
        const res = await axiosClient.post(`/foods/${foodId}/reviews`, { rating: star, comment: '' });
        setDraftReviewId(res.data.reviewId);
      }
      await Promise.all([
        onReviewsRefresh(),
        axiosClient.get(`/foods/${foodId}/can-review`),
      ]);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Lỗi khi gửi đánh giá');
    }
  };

  const submitReviewHandler = async (e) => {
    e.preventDefault();
    if (!comment.trim() && rating === 0) return;
    setReviewLoading(true);

    let mediaUrls = [];
    if (mediaFiles.length > 0) {
      try {
        const processedFiles = await Promise.all(
          mediaFiles.map((file) =>
            file.type.startsWith('image/')
              ? compressImageClient(file, { maxWidth: 1200, quality: 0.82 })
              : Promise.resolve(file),
          ),
        );
        const formData = new FormData();
        processedFiles.forEach((file) => formData.append('media', file));
        const { data } = await axiosClient.post('/upload/review-media', formData);
        mediaUrls = data.files;
      } catch {
        toast.error('Lỗi khi tải lên file đính kèm.');
        setReviewLoading(false);
        return;
      }
    }

    try {
      if (draftReviewId) {
        await axiosClient.put(`/foods/${foodId}/reviews/${draftReviewId}`, { rating, comment, mediaUrls });
      } else {
        await axiosClient.post(`/foods/${foodId}/reviews`, { rating, comment, mediaUrls });
      }
      toast.success('Cảm ơn bạn đã đánh giá! 🌟');
      setComment('');
      mediaPreviews.forEach((p) => URL.revokeObjectURL(p.url));
      setMediaFiles([]);
      setMediaPreviews([]);
      setDraftReviewId(null);

      const [, canReviewRes] = await Promise.all([
        onReviewsRefresh(),
        axiosClient.get(`/foods/${foodId}/can-review`),
      ]);
      setCanReview(canReviewRes.data.canReview);
      setCantReviewMessage(canReviewRes.data.message || '');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Lỗi khi gửi bình luận');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleMediaChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + mediaFiles.length > 5) {
      toast.error('Chỉ được tải lên tối đa 5 file.');
      return;
    }

    const validFiles = [];
    const previews = [];

    for (const file of files) {
      const isVideo = file.type.startsWith('video/');
      const maxSize = isVideo ? MAX_VIDEO_SIZE_BYTES : MAX_IMAGE_SIZE_BYTES;

      if (file.size > maxSize) {
        toast.error(`File ${file.name} vượt quá dung lượng cho phép (${isVideo ? '25MB' : '10MB'}).`);
        continue;
      }
      validFiles.push(file);
      previews.push({
        url: URL.createObjectURL(file),
        type: isVideo ? 'video' : 'image',
        file,
      });
    }

    setMediaFiles((prev) => [...prev, ...validFiles]);
    setMediaPreviews((prev) => [...prev, ...previews]);
  };

  const removeMedia = (index) => {
    URL.revokeObjectURL(mediaPreviews[index].url);
    setMediaFiles((prev) => prev.filter((_, i) => i !== index));
    setMediaPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const submitReplyHandler = async (reviewId) => {
    const text = replyContent[reviewId];
    if (!text || !text.trim()) return;
    try {
      await axiosClient.put(`/foods/${foodId}/reviews/${reviewId}/reply`, { reply: text });
      toast.success('Đã gửi câu trả lời!');
      setReplyContent((prev) => ({ ...prev, [reviewId]: '' }));
      await onReviewsRefresh();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Lỗi khi gửi câu trả lời');
    }
  };

  return (
    <>
      <div className="mt-10 bg-white rounded-3xl shadow-xl p-8 md:p-10">
        <h2 className="text-2xl font-bold mb-8 flex items-center gap-2">
          <MessageSquare className="text-primary" />
          Đánh giá của khách hàng
          <span className="ml-1 bg-primary/10 text-primary text-sm font-semibold px-2.5 py-0.5 rounded-full">
            {ratingCount || 0}
          </span>
        </h2>

        {reviews.length === 0 ? (
          <div className="text-center py-10 text-gray-400">
            <MessageSquare size={40} className="mx-auto mb-3 opacity-30" />
            <p>Chưa có đánh giá nào. Hãy là người đầu tiên!</p>
          </div>
        ) : (
          <div className="space-y-5 mb-8">
            {reviews.map((rv) => (
              <div key={rv._id} className="bg-gray-50 rounded-2xl p-5 border border-gray-100">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-primary to-emerald-400 rounded-full flex items-center justify-center font-bold text-white text-sm uppercase shadow">
                    {rv.user?.name ? rv.user.name.charAt(0) : 'U'}
                  </div>
                  <div className="flex-1">
                    <h5 className="font-bold text-dark text-sm">{rv.user?.name || 'Người dùng'}</h5>
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={13} fill={i < rv.rating ? '#FBBF24' : 'none'} stroke={i < rv.rating ? '#FBBF24' : '#D1D5DB'} />
                      ))}
                    </div>
                  </div>
                  <span className="text-xs text-gray-400 bg-white px-2.5 py-1 rounded-full border border-gray-100">
                    {new Date(rv.createdAt).toLocaleDateString('vi-VN')}
                  </span>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed pl-13">{rv.comment}</p>

                {rv.images && rv.images.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3 pl-13">
                    {rv.images.map((media, idx) => (
                      <div
                        key={idx}
                        className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-gray-200 cursor-pointer group"
                        onClick={() => setPreviewMediaModal(media)}
                      >
                        {media.type === 'video' ? (
                          <>
                            <video src={media.url} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/20 flex items-center justify-center group-hover:bg-black/30 transition-colors">
                              <PlayCircle size={20} className="text-white drop-shadow-md" />
                            </div>
                          </>
                        ) : (
                          <img src={media.url} alt="review media" loading="lazy" decoding="async" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {rv.adminReply && (
                  <div className="mt-3 ml-13 bg-primary-light p-4 rounded-xl border-l-4 border-primary">
                    <p className="text-xs font-bold text-primary mb-1">🏪 Phản hồi từ quán</p>
                    <p className="text-sm text-gray-700">{rv.adminReply}</p>
                  </div>
                )}

                {!rv.adminReply && user?.role === 'admin' && (
                  <div className="ml-13 mt-3 space-y-2">
                    <textarea
                      rows="2"
                      value={replyContent[rv._id] || ''}
                      onChange={(e) => setReplyContent((prev) => ({ ...prev, [rv._id]: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:border-primary text-sm bg-white"
                      placeholder="Nhập câu trả lời của bạn..."
                    />
                    <button
                      onClick={() => submitReplyHandler(rv._id)}
                      className="bg-primary text-white px-4 py-1.5 rounded-lg text-sm font-bold hover:bg-primary-dark transition-colors"
                    >
                      Trả lời
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {user ? (
          user.role === 'admin' ? null : !canReview ? (
            <div className="bg-amber-50 text-amber-800 p-4 rounded-2xl flex items-center gap-3 text-sm font-semibold border border-amber-200">
              <AlertTriangle size={18} className="flex-shrink-0 text-amber-600" />
              <span>{cantReviewMessage || 'Bạn cần đặt mua và nhận món ăn này trước khi đánh giá!'}</span>
            </div>
          ) : (
            <div className="bg-gradient-to-br from-[#F7F9F6] to-[#E8F5EE] p-6 rounded-2xl border border-[#E8EEE9]">
              <h3 className="font-bold text-lg mb-5 flex items-center gap-2 text-dark">
                <Star size={20} className="text-amber-400" /> Viết đánh giá của bạn
              </h3>
              <form onSubmit={submitReviewHandler}>
                <div className="mb-5">
                  <label className="block text-gray-700 font-semibold mb-2 text-sm">Xếp hạng</label>
                  <div className="flex items-center gap-1 mb-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => submitStarRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-0.5 hover:scale-125 transition-transform"
                      >
                        <Star
                          size={32}
                          fill={(hoverRating || rating) >= star ? '#FBBF24' : 'none'}
                          stroke={(hoverRating || rating) >= star ? '#FBBF24' : '#D1D5DB'}
                        />
                      </button>
                    ))}
                  </div>
                  <p className="text-sm font-semibold text-amber-600">
                    {RATING_LABELS[hoverRating || rating]}
                  </p>
                </div>

                <div className="mb-4">
                  <label className="block text-gray-700 font-semibold mb-2 text-sm">Bình luận</label>
                  <textarea
                    rows="3"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-[#E8EEE9] focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 bg-white text-sm resize-none mb-2"
                    placeholder="Chia sẻ cảm nhận của bạn về món ăn này..."
                    required={mediaFiles.length === 0}
                  />

                  <div className="mb-2">
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-gray-700 font-semibold text-sm">Ảnh/Video đính kèm (Tối đa 5)</label>
                      <span className="text-xs text-gray-500">{mediaFiles.length}/5 file</span>
                    </div>

                    {mediaPreviews.length > 0 && (
                      <div className="flex flex-wrap gap-3 mb-3">
                        {mediaPreviews.map((media, idx) => (
                          <div key={idx} className="relative w-20 h-20 rounded-xl overflow-hidden border border-gray-200 group bg-black/5">
                            {media.type === 'video' ? (
                              <div className="w-full h-full flex items-center justify-center bg-gray-100">
                                <PlayCircle size={24} className="text-gray-400" />
                                <video src={media.url} className="absolute inset-0 w-full h-full object-cover opacity-50" />
                              </div>
                            ) : (
                              <img src={media.url} alt="preview" className="w-full h-full object-cover" />
                            )}
                            <button
                              type="button"
                              onClick={() => removeMedia(idx)}
                              className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {mediaFiles.length < 5 && (
                      <div>
                        <input
                          type="file"
                          id="review-media"
                          multiple
                          accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                          onChange={handleMediaChange}
                          className="hidden"
                        />
                        <label
                          htmlFor="review-media"
                          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 hover:text-primary cursor-pointer transition-colors shadow-sm"
                        >
                          <ImagePlus size={16} /> Thêm Ảnh/Video
                        </label>
                        <p className="text-xs text-gray-400 mt-2">Ảnh (Max 10MB) - Video (Max 25MB)</p>
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={reviewLoading}
                  className="bg-primary text-white px-8 py-2.5 rounded-xl font-bold hover:bg-primary-dark transition-colors disabled:opacity-50 shadow-md shadow-primary/20"
                >
                  {reviewLoading ? 'Đang gửi...' : '📤 Gửi đánh giá'}
                </button>
              </form>
            </div>
          )
        ) : (
          <div className="bg-gradient-to-r from-primary-light/40 to-emerald-50/40 p-5 rounded-2xl flex items-center justify-between border border-primary-light">
            <div>
              <p className="font-semibold text-gray-700">Bạn muốn đánh giá món này?</p>
              <p className="text-sm text-gray-500">Đăng nhập để chia sẻ trải nghiệm của bạn</p>
            </div>
            <Link to="/login" className="bg-primary text-white px-5 py-2.5 rounded-xl font-bold shadow-md shadow-primary/20 hover:bg-primary-dark transition-colors text-sm whitespace-nowrap">
              Đăng nhập
            </Link>
          </div>
        )}
      </div>

      {previewMediaModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4" onClick={() => setPreviewMediaModal(null)}>
          <button
            className="absolute top-4 right-4 text-white/70 hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors"
            onClick={() => setPreviewMediaModal(null)}
          >
            <X size={24} />
          </button>

          <div className="max-w-4xl max-h-[90vh] w-full flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
            {previewMediaModal.type === 'video' ? (
              <video
                src={previewMediaModal.url}
                controls
                autoPlay
                className="max-w-full max-h-[85vh] rounded-lg shadow-2xl"
              />
            ) : (
              <img
                src={previewMediaModal.url}
                alt="Full preview"
                className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
              />
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default FoodReviewsSection;
