import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import {
  ShoppingCart,
  Bot,
  ArrowLeft,
  Star,
  Flame,
  Beef,
  Wheat,
  Droplets,
  AlertTriangle,
  CheckCircle2,
  Heart,
  ShieldAlert,
} from 'lucide-react';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../hooks/useAuth';
import { useFavorite } from '../hooks/useFavorite';
import { checkFoodHealthConflict } from '../utils/nutritionCalculator';
import FoodReviewsSection from '../components/food/FoodReviewsSection';

const FALLBACK_FOOD_IMAGE =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=800&auto=format&fit=crop';

const FoodDetail = () => {
  const { id } = useParams();
  const location = useLocation();
  const [food, setFood] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(null);
  const { addToCart } = useCart();
  const { user } = useAuth();
  const { toggleFavorite, isFavorited } = useFavorite();

  const healthProfile = user?.healthProfile;
  const allergyCheck = useMemo(() => {
    if (!food || !healthProfile) return { hasConflict: false, warnings: [] };
    return checkFoodHealthConflict(food, healthProfile);
  }, [food, healthProfile]);

  const refreshReviews = useCallback(async () => {
    const { data } = await axiosClient.get(`/foods/${id}/reviews`);
    setReviews(data);
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();

    const fetchFoodAndReviews = async () => {
      try {
        const [foodRes, reviewsRes] = await Promise.all([
          axiosClient.get(`/foods/${id}`, { signal: controller.signal }),
          axiosClient.get(`/foods/${id}/reviews`, { signal: controller.signal }),
        ]);
        setFood(foodRes.data);
        setReviews(reviewsRes.data);
      } catch (error) {
        if (error.name !== 'CanceledError' && error.code !== 'ERR_CANCELED') {
          console.error(error);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchFoodAndReviews();

    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary" />
      </div>
    );
  }
  if (!food) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-gray-500">
        <span className="text-6xl mb-4">🍽️</span>
        <p className="text-xl font-semibold">Không tìm thấy món ăn</p>
      </div>
    );
  }

  const backToFoods = location.state?.from || (food.category?.slug ? `/foods?category=${food.category.slug}` : '/foods');
  const nutritionItems = [
    { icon: <Flame size={18} className="text-orange-500" />, label: 'Calo', value: food.nutrition?.calories, unit: 'kcal' },
    { icon: <Beef size={18} className="text-red-400" />, label: 'Protein', value: food.nutrition?.protein, unit: 'g' },
    { icon: <Wheat size={18} className="text-amber-500" />, label: 'Carb', value: food.nutrition?.carbs, unit: 'g' },
    { icon: <Droplets size={18} className="text-blue-400" />, label: 'Fat', value: food.nutrition?.fat, unit: 'g' },
  ];

  return (
    <div className="container mx-auto px-4 md:px-12 py-10">
      <Link
        to={backToFoods}
        className="inline-flex items-center gap-2 bg-white border border-gray-200 text-gray-700 hover:bg-primary hover:text-white hover:border-primary px-5 py-2.5 rounded-full font-semibold mb-8 transition-all shadow-sm group"
      >
        <ArrowLeft size={18} className="transition-transform group-hover:-translate-x-1" />
        Quay lại thực đơn
      </Link>

      <div className="bg-white rounded-3xl shadow-xl overflow-hidden flex flex-col md:flex-row">
        <div className="md:w-1/2 flex flex-col">
          <div className="h-[380px] md:h-[450px] relative overflow-hidden">
            <img
              src={selectedImage || food.images?.[0] || FALLBACK_FOOD_IMAGE}
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = FALLBACK_FOOD_IMAGE;
              }}
              alt={food.name}
              className={`w-full h-full object-cover transition-transform duration-700 hover:scale-105 ${
                !food.isAvailable ? 'opacity-40 grayscale' : ''
              }`}
            />

            {!food.isAvailable && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/35 backdrop-blur-[1px]">
                <span className="bg-gray-900/85 text-white text-base font-bold px-6 py-2.5 rounded-full tracking-wide shadow-xl border border-white/20">
                  🚫 Tạm hết
                </span>
              </div>
            )}

            {food.isAvailable && (
              <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                {food.healthTags?.map((tag, idx) => (
                  <span key={idx} className="bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-full font-bold text-xs text-healthy shadow-sm">
                    🌿 {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-black/20 to-transparent md:hidden" />
          </div>

          {food.images?.length > 1 && (
            <div className="flex gap-2 p-4 bg-gray-50 overflow-x-auto">
              {food.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(img)}
                  className={`relative w-20 h-20 flex-shrink-0 rounded-xl overflow-hidden border-2 transition-all ${
                    (selectedImage || food.images[0]) === img ? 'border-primary shadow-md' : 'border-transparent hover:border-primary/40'
                  }`}
                >
                  <img src={img} alt={`Thumbnail ${idx + 1}`} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="md:w-1/2 p-8 md:p-10 flex flex-col">
          <span className="inline-block text-xs font-bold text-primary uppercase tracking-widest bg-primary-light px-3 py-1 rounded-full mb-3 self-start">
            {food.category?.name}
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold text-dark mb-3 leading-tight">{food.name}</h1>

          {food.ratingAverage > 0 && (
            <div className="flex items-center gap-2 mb-4">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} size={16} fill={s <= Math.round(food.ratingAverage) ? '#FBBF24' : 'none'} stroke={s <= Math.round(food.ratingAverage) ? '#FBBF24' : '#D1D5DB'} />
                ))}
              </div>
              <span className="font-bold text-sm text-gray-700">{food.ratingAverage?.toFixed(1)}</span>
              <span className="text-sm text-gray-400">({food.ratingCount || 0} đánh giá)</span>
            </div>
          )}

          {!food.isAvailable && (
            <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 text-sm font-semibold px-4 py-2 rounded-xl mb-3">
              <span>🚫</span> Món ăn này hiện đang tạm hết
            </div>
          )}
          <p className={`text-3xl font-black mb-5 ${
            food.isAvailable ? 'text-primary' : 'text-gray-400 line-through'
          }`}>{food.price.toLocaleString('vi-VN')}đ</p>
          <p className="text-gray-600 mb-6 leading-relaxed">{food.description}</p>

          <div className="grid grid-cols-4 gap-3 mb-6">
            {nutritionItems.map((item) => (
              <div key={item.label} className="bg-gradient-to-b from-gray-50 to-white border border-gray-100 rounded-2xl p-3 text-center shadow-sm">
                <div className="flex justify-center mb-1">{item.icon}</div>
                <p className="font-black text-base text-dark">{item.value}<span className="text-xs font-normal text-gray-400 ml-0.5">{item.unit}</span></p>
                <p className="text-xs text-gray-500 mt-0.5">{item.label}</p>
              </div>
            ))}
          </div>

          <div className="space-y-3 mb-6">
            <div className="flex items-start gap-2 text-sm">
              <CheckCircle2 size={16} className="text-healthy flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-gray-700">Thành phần: </span>
                <span className="text-gray-500">{food.ingredients.join(', ')}</span>
              </div>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <CheckCircle2 size={16} className="text-blue-500 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-gray-700">Phù hợp cho: </span>
                <span className="text-gray-500">{food.suitableFor.join(', ')}</span>
              </div>
            </div>
            {food.warningFor?.length > 0 && (
              <div className="flex items-start gap-2 text-sm bg-red-50 p-3 rounded-xl border border-red-100">
                <AlertTriangle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-red-600">Lưu ý: </span>
                  <span className="text-red-500">{food.warningFor.join(', ')}</span>
                </div>
              </div>
            )}

            {allergyCheck.hasConflict && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 space-y-1.5 animate-pulse">
                <div className="flex items-center gap-2 font-bold text-sm text-rose-700">
                  <ShieldAlert size={18} />
                  <span>Cảnh báo sức khỏe cá nhân (Dành riêng cho bạn)</span>
                </div>
                {allergyCheck.warnings.map((w, i) => (
                  <p key={i} className="text-xs text-rose-700 leading-relaxed pl-6">
                    • {w.message}
                  </p>
                ))}
              </div>
            )}
          </div>

          {user?.role !== 'admin' && (
            <div className="mt-auto flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => addToCart(food)}
                disabled={!food.isAvailable}
                className={`flex-1 py-3.5 rounded-xl font-bold shadow-lg flex items-center justify-center gap-2 transition-all ${
                  food.isAvailable
                    ? 'bg-primary text-white hover:bg-primary-dark hover:-translate-y-0.5'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                <ShoppingCart size={20} /> {food.isAvailable ? 'Thêm vào giỏ' : 'Tạm hết'}
              </button>
              <button
                onClick={() => food.isAvailable && toggleFavorite(food)}
                disabled={!food.isAvailable}
                className={`py-3.5 px-5 rounded-xl font-bold border-2 flex items-center justify-center gap-2 transition-all ${
                  !food.isAvailable
                    ? 'bg-gray-100 border-gray-200 text-gray-300 cursor-not-allowed'
                    : isFavorited(food._id)
                    ? 'bg-red-50 border-red-300 text-red-500 hover:bg-red-100 hover:-translate-y-0.5'
                    : 'bg-white border-gray-200 text-gray-500 hover:border-red-300 hover:text-red-400 hover:-translate-y-0.5'
                }`}
                title={!food.isAvailable ? 'Món tạm hết' : isFavorited(food._id) ? 'Xóa khỏi yêu thích' : 'Thêm vào yêu thích'}
              >
                <Heart size={20} fill={food.isAvailable && isFavorited(food._id) ? 'currentColor' : 'none'} />
                {isFavorited(food._id) && food.isAvailable ? 'Đã yêu thích' : 'Yêu thích'}
              </button>
              <Link
                to={`/ai-recommend?ask=${encodeURIComponent('Món ' + food.name + ' có phù hợp với tôi không?')}`}
                className="flex-1 bg-white text-dark border-2 border-gray-200 py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:border-primary hover:text-primary transition-all"
              >
                <Bot size={20} /> Tư vấn món này
              </Link>
            </div>
          )}
        </div>
      </div>

      <FoodReviewsSection
        foodId={id}
        ratingCount={food.ratingCount}
        user={user}
        reviews={reviews}
        onReviewsRefresh={refreshReviews}
      />
    </div>
  );
};

export default FoodDetail;
