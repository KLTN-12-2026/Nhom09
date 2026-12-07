import {
  Bell,
  Bot,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  Package,
  TrendingUp,
  User,
  Users,
} from 'lucide-react';

export const statusLabels = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  preparing: 'Đang chuẩn bị',
  shipping: 'Đang giao hàng',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
};

export const statusBadgeStyles = {
  pending: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
  },
  confirmed: {
    bg: 'bg-blue-50',
    text: 'text-blue-800',
    border: 'border-blue-200',
    dot: 'bg-blue-500',
  },
  preparing: {
    bg: 'bg-indigo-50',
    text: 'text-indigo-800',
    border: 'border-indigo-200',
    dot: 'bg-indigo-500',
  },
  shipping: {
    bg: 'bg-cyan-50',
    text: 'text-cyan-800',
    border: 'border-cyan-200',
    dot: 'bg-cyan-500',
  },
  completed: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    dot: 'bg-emerald-600',
  },
  cancelled: {
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
  },
};

export const tabs = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'orders', label: 'Đơn hàng', icon: ClipboardList },
  { id: 'foods', label: 'Thực đơn', icon: Package },
  { id: 'customers', label: 'Khách hàng', icon: Users },
  { id: 'revenue', label: 'Doanh thu', icon: TrendingUp },
  { id: 'ai_logs', label: 'Nhật ký AI', icon: Bot },
  { id: 'notifications', label: 'Thông báo', icon: Bell },
  { id: 'profile', label: 'Hồ sơ cá nhân', icon: User },
  { id: 'public_menu', label: 'Xem trang chủ', icon: ExternalLink },
];

export const emptyFoodForm = {
  name: '',
  price: '',
  category: '',
  description: '',
  image: '',
  ingredients: '',
  calories: '',
  protein: '',
  carbs: '',
  fat: '',
  healthTags: '',
  suitableFor: '',
  warningFor: '',
  isAvailable: true,
  isVegetarian: false,
};

export const emptyCategoryForm = {
  name: '',
  description: '',
};

export const formatCurrency = (value = 0) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);

export const formatDate = (value) =>
  value ? new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '—';

export const getTimeGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 11) return 'Chào buổi sáng';
  if (hour < 14) return 'Chào buổi trưa';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
};
