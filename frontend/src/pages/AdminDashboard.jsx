import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { toast } from 'react-toastify';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../hooks/useAuth';
import { compressImageClient } from '../utils/imageCompression';
import {
  emptyCategoryForm,
  emptyFoodForm,
  statusLabels,
  tabs,
} from '../components/admin/adminConstants';
import OverviewTab from '../components/admin/OverviewTab';

const OrdersTab = lazy(() => import('../components/admin/OrdersTab'));
const FoodsTab = lazy(() => import('../components/admin/FoodsTab'));
const UsersTab = lazy(() => import('../components/admin/UsersTab'));
const RevenueTab = lazy(() => import('../components/admin/RevenueTab'));
const NotificationsTab = lazy(() => import('../components/admin/NotificationsTab'));
const AILogsTab = lazy(() => import('../components/admin/AILogsTab'));
const AdminProfileTab = lazy(() => import('../components/admin/AdminProfileTab'));
const AdminModals = lazy(() => import('../components/admin/AdminModals'));

const TabLoadingFallback = () => (
  <div className="rounded-2xl border border-[#E8EEE9] bg-white p-12 text-center shadow-xs">
    <RefreshCw className="mx-auto mb-3 animate-spin text-[#16845B]" size={24} />
    <p className="text-xs font-medium text-[#758278]">Đang tải module quản trị...</p>
  </div>
);

const AdminDashboard = () => {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const avatarInputRef = useRef(null);
  const foodImageInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [overviewTimeRange, setOverviewTimeRange] = useState('today');

  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [foods, setFoods] = useState([]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [orderSearchTerm, setOrderSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [orderPaymentStatusFilter, setOrderPaymentStatusFilter] = useState('all');
  const [orderPaymentMethodFilter, setOrderPaymentMethodFilter] = useState('all');
  const [foodSearchTerm, setFoodSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [customerNameFilter, setCustomerNameFilter] = useState('');
  const [notificationFilter, setNotificationFilter] = useState('all');

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [editingFood, setEditingFood] = useState(null);
  const [foodForm, setFoodForm] = useState(emptyFoodForm);
  const [foodImageUploading, setFoodImageUploading] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [categoryForm, setCategoryForm] = useState(emptyCategoryForm);

  const now = new Date();
  const currentLocalYear = now.getFullYear().toString();
  const currentLocalMonth = String(now.getMonth() + 1).padStart(2, '0');
  const currentLocalDate = `${currentLocalYear}-${currentLocalMonth}-${String(now.getDate()).padStart(2, '0')}`;

  const [revenueFilterType, setRevenueFilterType] = useState('month');
  const [revenueFilterDate, setRevenueFilterDate] = useState(currentLocalDate);
  const [revenueFilterMonth, setRevenueFilterMonth] = useState(`${currentLocalYear}-${currentLocalMonth}`);
  const [revenueFilterYear, setRevenueFilterYear] = useState(currentLocalYear);

  const [aiLogs, setAiLogs] = useState([]);
  const [aiLogsLoading, setAiLogsLoading] = useState(false);
  const [aiTopicFilter, setAiTopicFilter] = useState('all');
  const [aiSearchTerm, setAiSearchTerm] = useState('');
  const [selectedAILog, setSelectedAILog] = useState(null);
  const [deletingAILogId, setDeletingAILogId] = useState(null);

  const [adminProfileForm, setAdminProfileForm] = useState({ name: user?.name || '' });
  const [adminPasswordForm, setAdminPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({ name: '', phone: '', address: '' });
  const [userFormError, setUserFormError] = useState('');

  const fetchAILogs = useCallback(async () => {
    setAiLogsLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('limit', '50');
      if (aiTopicFilter && aiTopicFilter !== 'all') params.append('topic', aiTopicFilter);
      if (aiSearchTerm.trim()) params.append('search', aiSearchTerm.trim());

      const { data } = await axiosClient.get(`/ai/logs?${params.toString()}`);
      setAiLogs(data.logs || []);
    } catch {
      toast.error('Không thể tải nhật ký câu hỏi AI.');
    } finally {
      setAiLogsLoading(false);
    }
  }, [aiTopicFilter, aiSearchTerm]);

  useEffect(() => {
    if (activeTab !== 'ai_logs') return undefined;
    const controller = new AbortController();
    let isMounted = true;

    const load = async () => {
      setAiLogsLoading(true);
      try {
        const params = new URLSearchParams();
        params.append('limit', '50');
        if (aiTopicFilter && aiTopicFilter !== 'all') params.append('topic', aiTopicFilter);
        if (aiSearchTerm.trim()) params.append('search', aiSearchTerm.trim());

        const { data } = await axiosClient.get(`/ai/logs?${params.toString()}`, {
          signal: controller.signal,
        });
        if (isMounted) setAiLogs(data.logs || []);
      } catch (err) {
        if (isMounted && err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          toast.error('Không thể tải nhật ký câu hỏi AI.');
        }
      } finally {
        if (isMounted) setAiLogsLoading(false);
      }
    };
    load();
    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [activeTab, aiTopicFilter, aiSearchTerm]);

  useEffect(() => {
    const syncProfileForm = setTimeout(() => {
      setAdminProfileForm({ name: user?.name || '' });
    }, 0);
    return () => clearTimeout(syncProfileForm);
  }, [user?.name]);

  const fetchAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [dashboardRes, ordersRes, foodsRes, usersRes, categoriesRes, notificationsRes] = await Promise.all([
        axiosClient.get('/admin/dashboard'),
        axiosClient.get('/admin/orders'),
        axiosClient.get('/admin/foods'),
        axiosClient.get('/admin/users'),
        axiosClient.get('/categories'),
        axiosClient.get('/admin/notifications'),
      ]);

      setStats(dashboardRes.data);
      setOrders(ordersRes.data);
      setFoods(foodsRes.data);
      setUsers(usersRes.data);
      setCategories(categoriesRes.data);
      setNotifications(notificationsRes.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Không thể tải dữ liệu quản trị.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user || user.role !== 'admin') return undefined;
    const loadTimer = setTimeout(() => {
      fetchAdminData();
    }, 0);
    return () => clearTimeout(loadTimer);
  }, [user, fetchAdminData]);

  useEffect(() => {
    if (!user || user.role !== 'admin') return undefined;

    const baseUrl = import.meta.env.VITE_API_URL
      ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '')
      : '';
    const token = localStorage.getItem('token');
    if (!token) return undefined;
    const socket = io(baseUrl || window.location.origin, {
      auth: { token },
    });

    socket.on('newOrder', (order) => {
      setOrders((prev) => [order, ...prev]);
      setStats((prev) => (prev ? { ...prev, totalOrders: prev.totalOrders + 1 } : prev));
      toast.info(`🔔 Đơn hàng mới: #${order._id?.slice(-6)?.toUpperCase()}`);
    });
    socket.on('newNotification', (notification) => setNotifications((prev) => [notification, ...prev]));
    socket.on('foodAdded', (food) => setFoods((prev) => [food, ...prev]));
    socket.on('foodUpdated', (updatedFood) =>
      setFoods((prev) => prev.map((f) => (f._id === updatedFood._id ? updatedFood : f))),
    );
    socket.on('foodDeleted', (foodId) => setFoods((prev) => prev.filter((f) => f._id !== foodId)));
    socket.on('categoryAdded', (category) => setCategories((prev) => [...prev, category]));
    socket.on('orderUpdated', (updatedOrder) => {
      setOrders((prev) => prev.map((o) => (o._id === updatedOrder._id ? updatedOrder : o)));
      setSelectedOrder((current) => (current?._id === updatedOrder._id ? updatedOrder : current));
    });
    socket.on('notificationRead', (notificationId) => {
      setNotifications((prev) =>
        prev.map((n) => (n._id === notificationId ? { ...n, isRead: true } : n)),
      );
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  const unreadNotifications = useMemo(() => notifications.filter((n) => !n.isRead).length, [notifications]);
  const pendingOrdersCount = useMemo(() => orders.filter((o) => o.orderStatus === 'pending').length, [orders]);

  const revenueToday = useMemo(() => {
    const today = new Date().toDateString();
    return orders
      .filter(
        (order) =>
          order.paymentStatus === 'paid' &&
          order.orderStatus !== 'cancelled' &&
          new Date(order.createdAt).toDateString() === today,
      )
      .reduce((sum, order) => sum + (order.totalAmount || 0), 0);
  }, [orders]);

  const overviewStats = useMemo(() => {
    const refNow = new Date();
    const todayStr = refNow.toDateString();
    const weekAgo = new Date(refNow);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const startOfMonth = new Date(refNow.getFullYear(), refNow.getMonth(), 1);

    const filtered = orders.filter((order) => {
      if (order.orderStatus === 'cancelled') return false;
      const orderDate = new Date(order.createdAt);
      if (overviewTimeRange === 'today') return orderDate.toDateString() === todayStr;
      if (overviewTimeRange === 'week') return orderDate >= weekAgo;
      if (overviewTimeRange === 'month') return orderDate >= startOfMonth;
      return true;
    });

    const revenue = filtered
      .filter((o) => o.paymentStatus === 'paid')
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    const usersCount = users.filter((u) => {
      if (!u.createdAt) return false;
      const joinDate = new Date(u.createdAt);
      if (overviewTimeRange === 'today') return joinDate.toDateString() === todayStr;
      if (overviewTimeRange === 'week') return joinDate >= weekAgo;
      if (overviewTimeRange === 'month') return joinDate >= startOfMonth;
      return true;
    }).length;

    return { revenue, ordersCount: filtered.length, usersCount };
  }, [orders, users, overviewTimeRange]);

  const adminMetrics = useMemo(() => {
    const activeOrders = orders.filter((order) => !['completed', 'cancelled'].includes(order.orderStatus)).length;
    const shippingOrders = orders.filter((order) => order.orderStatus === 'shipping').length;
    const hiddenFoods = foods.filter((food) => food.isAvailable === false).length;
    const paidOrders = orders.filter((order) => order.paymentStatus === 'paid').length;
    const averageOrder = paidOrders ? Math.round((stats?.totalRevenue || 0) / paidOrders) : 0;

    return { activeOrders, shippingOrders, hiddenFoods, averageOrder, paidOrders };
  }, [foods, orders, stats]);

  const revenueStats = useMemo(() => {
    const groups = {};
    orders
      .filter((o) => o.paymentStatus === 'paid' && o.orderStatus !== 'cancelled')
      .forEach((order) => {
        const dateObj = new Date(order.createdAt);
        const orderYear = dateObj.getFullYear().toString();
        const monthNum = dateObj.getMonth() + 1;
        const dayNum = dateObj.getDate();
        const orderMonth = `${orderYear}-${String(monthNum).padStart(2, '0')}`;
        const orderDate = `${orderYear}-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

        let groupLabel;
        let sortKey;

        if (revenueFilterType === 'year') {
          if (orderYear !== revenueFilterYear) return;
          groupLabel = `Tháng ${monthNum}/${orderYear}`;
          sortKey = orderMonth;
        } else if (revenueFilterType === 'month') {
          if (orderMonth !== revenueFilterMonth) return;
          groupLabel = dateObj.toLocaleDateString('vi-VN');
          sortKey = orderDate;
        } else {
          if (orderDate !== revenueFilterDate) return;
          groupLabel = dateObj.toLocaleDateString('vi-VN');
          sortKey = orderDate;
        }

        if (!groups[sortKey]) groups[sortKey] = { label: groupLabel, sortKey, revenue: 0, orders: 0, orderList: [] };
        groups[sortKey].revenue += order.totalAmount || 0;
        groups[sortKey].orders += 1;
        groups[sortKey].orderList.push(order);
      });
    return Object.values(groups).sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  }, [orders, revenueFilterType, revenueFilterDate, revenueFilterMonth, revenueFilterYear]);

  const periodPaidOrders = useMemo(() => {
    return orders
      .filter((o) => o.paymentStatus === 'paid' && o.orderStatus !== 'cancelled')
      .filter((order) => {
        const dateObj = new Date(order.createdAt);
        const orderYear = dateObj.getFullYear().toString();
        const monthNum = dateObj.getMonth() + 1;
        const dayNum = dateObj.getDate();
        const orderMonth = `${orderYear}-${String(monthNum).padStart(2, '0')}`;
        const orderDate = `${orderYear}-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

        if (revenueFilterType === 'year') return orderYear === revenueFilterYear;
        if (revenueFilterType === 'month') return orderMonth === revenueFilterMonth;
        return orderDate === revenueFilterDate;
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [orders, revenueFilterType, revenueFilterDate, revenueFilterMonth, revenueFilterYear]);

  const topSellingFoods = useMemo(() => {
    const counts = {};
    orders.forEach((order) => {
      if (order.orderStatus !== 'cancelled') {
        order.items?.forEach((item) => {
          counts[item.food] = (counts[item.food] || 0) + (item.quantity || 1);
        });
      }
    });

    return [...foods]
      .map((food) => ({
        ...food,
        computedSoldCount: counts[food._id] || 0,
      }))
      .sort((a, b) => b.computedSoldCount - a.computedSoldCount)
      .slice(0, 5);
  }, [foods, orders]);

  const filteredOrders = useMemo(() => {
    const rawTerm = orderSearchTerm.trim().toLowerCase();
    const cleanTerm = rawTerm.replace(/^#/, '').trim();

    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.orderStatus !== statusFilter) return false;
      if (orderPaymentStatusFilter !== 'all' && order.paymentStatus !== orderPaymentStatusFilter) return false;
      if (orderPaymentMethodFilter !== 'all' && order.paymentMethod !== orderPaymentMethodFilter) return false;
      if (!cleanTerm) return true;

      const orderId = String(order._id || '').toLowerCase();
      const shortId = orderId.slice(-8);
      const userName = String(order.user?.name || '').toLowerCase();
      const email = String(order.email || '').toLowerCase();
      const phone = String(order.phone || '').toLowerCase();
      const address = String(order.shippingAddress || '').toLowerCase();
      const note = String(order.note || '').toLowerCase();
      const itemsNames = (order.items || []).map((i) => i.name || '').join(' ').toLowerCase();
      const payMethod = String(order.paymentMethod || '').toLowerCase();
      const payStatusText = order.paymentStatus === 'paid' ? 'đã thanh toán paid' : 'chờ thanh toán chưa thanh toán unpaid';
      const orderStatusText = statusLabels[order.orderStatus] ? statusLabels[order.orderStatus].toLowerCase() : '';

      return (
        orderId.includes(cleanTerm) ||
        shortId.includes(cleanTerm) ||
        `#${orderId}`.includes(rawTerm) ||
        `#${shortId}`.includes(rawTerm) ||
        userName.includes(cleanTerm) ||
        email.includes(cleanTerm) ||
        phone.includes(cleanTerm) ||
        address.includes(cleanTerm) ||
        note.includes(cleanTerm) ||
        itemsNames.includes(cleanTerm) ||
        payMethod.includes(cleanTerm) ||
        payStatusText.includes(cleanTerm) ||
        orderStatusText.includes(cleanTerm)
      );
    });
  }, [orders, orderSearchTerm, statusFilter, orderPaymentStatusFilter, orderPaymentMethodFilter]);

  const orderStatusCounts = useMemo(() => {
    const counts = { all: orders.length, pending: 0, confirmed: 0, preparing: 0, shipping: 0, completed: 0, cancelled: 0 };
    orders.forEach((o) => {
      if (counts[o.orderStatus] !== undefined) counts[o.orderStatus] += 1;
    });
    return counts;
  }, [orders]);

  const filteredFoods = useMemo(() => {
    const term = foodSearchTerm.toLowerCase().trim();
    return foods.filter((food) => {
      const categoryName = food.category?.name || '';
      const categoryId = food.category?._id || food.category || 'uncategorized';
      const matchesCategory = selectedCategory === 'all' || categoryId === selectedCategory;
      const matchesAvailability =
        availabilityFilter === 'all' ||
        (availabilityFilter === 'hidden' && food.isAvailable === false) ||
        (availabilityFilter === 'active' && food.isAvailable !== false);
      const matchesSearch = `${food.name} ${categoryName} ${food.description || ''}`.toLowerCase().includes(term);
      return matchesCategory && matchesAvailability && matchesSearch;
    });
  }, [foods, foodSearchTerm, selectedCategory, availabilityFilter]);

  const categorySummaries = useMemo(() => {
    const uncategorized = { _id: 'uncategorized', name: 'Chưa phân loại', count: 0, active: 0, hidden: 0 };
    const summaries = categories.map((category) => ({
      _id: category._id,
      name: category.name,
      count: 0,
      active: 0,
      hidden: 0,
    }));
    const byId = new Map(summaries.map((category) => [category._id, category]));

    foods.forEach((food) => {
      const categoryId = food.category?._id || food.category || 'uncategorized';
      const summary = byId.get(categoryId) || uncategorized;
      summary.count += 1;
      if (food.isAvailable === false) summary.hidden += 1;
      else summary.active += 1;
    });

    return [
      {
        _id: 'all',
        name: 'Tất cả',
        count: foods.length,
        active: foods.filter((food) => food.isAvailable !== false).length,
        hidden: foods.filter((food) => food.isAvailable === false).length,
      },
      ...summaries,
      ...(uncategorized.count ? [uncategorized] : []),
    ];
  }, [categories, foods]);

  const filteredUsers = useMemo(() => {
    const nameTerm = customerNameFilter.toLowerCase().trim();
    return users.filter(
      (item) =>
        (item.name || '').toLowerCase().includes(nameTerm) ||
        (item.email || '').toLowerCase().includes(nameTerm) ||
        (item.phone || '').includes(nameTerm),
    );
  }, [users, customerNameFilter]);

  const handleMarkNotificationAsRead = async (id) => {
    try {
      const { data } = await axiosClient.put(`/admin/notifications/${id}/read`);
      setNotifications((current) => current.map((n) => (n._id === id ? data : n)));
    } catch (error) {
      console.error('Lỗi khi đánh dấu đã đọc:', error);
    }
  };

  const handleMarkAllNotificationsAsRead = async () => {
    try {
      await Promise.all(
        notifications.filter((n) => !n.isRead).map((n) => axiosClient.put(`/admin/notifications/${n._id}/read`)),
      );
      setNotifications((current) => current.map((n) => ({ ...n, isRead: true })));
      toast.success('Đã đánh dấu tất cả thông báo là đã đọc');
    } catch {
      toast.error('Không thể cập nhật thông báo.');
    }
  };

  const handleDeleteNotification = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      await axiosClient.delete(`/admin/notifications/${id}`);
      setNotifications((current) => current.filter((n) => n._id !== id));
      toast.success('Đã xóa thông báo');
    } catch {
      toast.error('Không thể xóa thông báo.');
    }
  };

  const handleClearAllNotifications = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa toàn bộ thông báo không?')) return;
    try {
      await axiosClient.delete('/admin/notifications');
      setNotifications([]);
      toast.success('Đã xóa toàn bộ thông báo');
    } catch {
      toast.error('Không thể xóa tất cả thông báo.');
    }
  };

  const getNotificationFoodId = (notification) => {
    if (!notification?.food) return '';
    return typeof notification.food === 'string' ? notification.food : notification.food._id || '';
  };

  const handleOpenNotification = async (notification) => {
    if (!notification.isRead) await handleMarkNotificationAsRead(notification._id);
    const foodId = getNotificationFoodId(notification);
    if (foodId) navigate(`/food/${foodId}`);
  };

  const handleDeleteAILog = async (id) => {
    if (!window.confirm('Xóa nhật ký câu hỏi này?')) return;
    setDeletingAILogId(id);
    try {
      await axiosClient.delete(`/ai/logs/${id}`);
      setAiLogs((prev) => prev.filter((l) => l._id !== id));
      if (selectedAILog?._id === id) setSelectedAILog(null);
      toast.success('Đã xóa nhật ký câu hỏi thành công.');
    } catch {
      toast.error('Không thể xóa nhật ký câu hỏi.');
    } finally {
      setDeletingAILogId(null);
    }
  };

  const handleClearAllAILogs = async () => {
    if (!window.confirm('CẢNH BÁO: Xóa TOÀN BỘ nhật ký câu hỏi AI của tất cả người dùng? Hành động này không thể hoàn tác.')) return;
    try {
      await axiosClient.delete('/ai/logs');
      setAiLogs([]);
      setSelectedAILog(null);
      toast.success('Đã xóa toàn bộ nhật ký câu hỏi AI.');
    } catch {
      toast.error('Không thể xóa toàn bộ nhật ký.');
    }
  };

  const openFoodForm = (food = null) => {
    setEditingFood(food || {});
    setFoodForm(
      food
        ? {
            name: food.name || '',
            price: food.price ?? '',
            category: food.category?._id || food.category || categories[0]?._id || '',
            description: food.description || '',
            image: food.images?.[0] || '',
            ingredients: (food.ingredients || []).join(', '),
            calories: food.nutrition?.calories ?? '',
            protein: food.nutrition?.protein ?? '',
            carbs: food.nutrition?.carbs ?? '',
            fat: food.nutrition?.fat ?? '',
            healthTags: (food.healthTags || []).join(', '),
            suitableFor: (food.suitableFor || []).join(', '),
            warningFor: (food.warningFor || []).join(', '),
            isAvailable: food.isAvailable !== false,
            isVegetarian: Boolean(food.isVegetarian),
          }
        : { ...emptyFoodForm, category: categories[0]?._id || '' },
    );
  };

  const closeFoodForm = () => {
    setEditingFood(null);
    setFoodForm(emptyFoodForm);
  };

  const handleFoodImageUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setFoodImageUploading(true);
    try {
      const compressed = await compressImageClient(file, { maxWidth: 1000, quality: 0.82 });
      const formData = new FormData();
      formData.append('image', compressed);

      const { data } = await axiosClient.post('/upload/food-image', formData);
      setFoodForm((prev) => ({ ...prev, image: data.url }));
      toast.success('Đã tải ảnh lên thành công!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Không thể tải ảnh lên.');
    } finally {
      setFoodImageUploading(false);
      event.target.value = '';
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleAdminAvatarChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setAvatarUploading(true);
    try {
      const compressed = await compressImageClient(file, { maxWidth: 400, quality: 0.85 });
      const formData = new FormData();
      formData.append('image', compressed);

      const { data } = await axiosClient.post('/upload/avatar', formData);
      const { data: updatedProfile } = await axiosClient.put('/auth/profile', { avatar: data.url });
      updateUser(updatedProfile);
      toast.success('Đã cập nhật avatar thành công!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Không thể cập nhật avatar.');
    } finally {
      setAvatarUploading(false);
      event.target.value = '';
    }
  };

  const handleAdminProfileUpdate = async (event) => {
    event.preventDefault();
    try {
      const { data } = await axiosClient.put('/auth/profile', {
        name: adminProfileForm.name.trim(),
      });
      updateUser(data);
      toast.success('Đã cập nhật hồ sơ cá nhân.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Không thể cập nhật hồ sơ cá nhân.');
    }
  };

  const handleAdminPasswordChange = async (event) => {
    event.preventDefault();
    if (adminPasswordForm.newPassword !== adminPasswordForm.confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp.');
      return;
    }

    try {
      const { data } = await axiosClient.put('/auth/change-password', {
        currentPassword: adminPasswordForm.currentPassword,
        newPassword: adminPasswordForm.newPassword,
      });
      setAdminPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success(data.message || 'Đã thay đổi mật khẩu thành công.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Không thể thay đổi mật khẩu.');
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      const { data } = await axiosClient.put(`/admin/orders/${id}/status`, { status });
      setOrders((current) => current.map((order) => (order._id === id ? data : order)));
      setSelectedOrder((current) => (current?._id === id ? data : current));
      toast.success(`Đã cập nhật đơn hàng thành: ${statusLabels[status]}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Lỗi cập nhật đơn hàng.');
    }
  };

  const handleUpdatePaymentStatus = async (id, paymentStatus) => {
    try {
      const { data } = await axiosClient.put(`/admin/orders/${id}/payment-status`, { paymentStatus });
      setOrders((current) => current.map((order) => (order._id === id ? data : order)));
      setSelectedOrder((current) => (current?._id === id ? data : current));
      toast.success(
        paymentStatus === 'paid'
          ? 'Đã xác nhận thanh toán thành công cho đơn hàng!'
          : 'Đã cập nhật trạng thái thanh toán.',
      );
    } catch (error) {
      toast.error(error.response?.data?.message || 'Lỗi cập nhật thanh toán.');
    }
  };

  const handleToggleAvailability = async (food) => {
    try {
      await axiosClient.put(`/foods/${food._id}`, { isAvailable: food.isAvailable === false });
      setFoods((current) =>
        current.map((f) => (f._id === food._id ? { ...f, isAvailable: food.isAvailable === false } : f)),
      );
      toast.success(food.isAvailable !== false ? `Đã tạm ẩn: ${food.name}` : `Đã mở bán lại: ${food.name}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Lỗi cập nhật trạng thái món ăn.');
    }
  };

  const handleSaveFood = async (event) => {
    event.preventDefault();
    setSaving(true);

    const splitTags = (str) => str.split(',').map((s) => s.trim()).filter(Boolean);
    const payload = {
      name: foodForm.name.trim(),
      price: Number(foodForm.price) || 0,
      category: foodForm.category,
      description: foodForm.description.trim() || 'Đang cập nhật mô tả món ăn.',
      images: foodForm.image
        ? [foodForm.image.trim()]
        : ['https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=800&auto=format&fit=crop'],
      ingredients: splitTags(foodForm.ingredients),
      nutrition: {
        calories: foodForm.calories !== '' ? Number(foodForm.calories) : undefined,
        protein: foodForm.protein !== '' ? Number(foodForm.protein) : undefined,
        carbs: foodForm.carbs !== '' ? Number(foodForm.carbs) : undefined,
        fat: foodForm.fat !== '' ? Number(foodForm.fat) : undefined,
      },
      healthTags: splitTags(foodForm.healthTags),
      suitableFor: splitTags(foodForm.suitableFor),
      warningFor: splitTags(foodForm.warningFor),
      isAvailable: foodForm.isAvailable,
      isVegetarian: foodForm.isVegetarian,
    };

    try {
      if (editingFood?._id) {
        await axiosClient.put(`/foods/${editingFood._id}`, payload);
        toast.success('Đã lưu thay đổi món ăn.');
      } else {
        await axiosClient.post('/foods', payload);
        toast.success('Đã thêm món ăn mới.');
      }
      closeFoodForm();
      const { data } = await axiosClient.get('/admin/foods');
      setFoods(data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Không thể lưu món ăn.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFood = async (id) => {
    if (!window.confirm('Ẩn món ăn này khỏi thực đơn?')) return;
    try {
      const { data } = await axiosClient.delete(`/foods/${id}`);
      setFoods((current) => current.map((food) => (food._id === id ? data.food : food)));
      toast.success('Đã ẩn món ăn khỏi thực đơn.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Không thể ẩn món ăn.');
    }
  };

  const handleCreateCategory = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { data } = await axiosClient.post('/categories', {
        name: categoryForm.name.trim(),
        description: categoryForm.description.trim(),
      });
      setCategories((current) => [...current, data]);
      setSelectedCategory(data._id);
      setCategoryForm(emptyCategoryForm);
      setIsCategoryModalOpen(false);
      toast.success('Đã thêm danh mục mới.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Không thể thêm danh mục.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleUserBlock = async (customer) => {
    const nextBlocked = !customer.isBlocked;
    const actionLabel = nextBlocked ? 'khóa' : 'mở khóa';
    if (!window.confirm(`${actionLabel} tài khoản ${customer.name}?`)) return;
    try {
      const { data } = await axiosClient.put(`/admin/users/${customer._id}/block`, {
        isBlocked: nextBlocked,
      });
      setUsers((current) => current.map((item) => (item._id === customer._id ? { ...item, ...data } : item)));
      toast.success(`Đã ${actionLabel} tài khoản ${customer.name}.`);
    } catch (error) {
      toast.error(error.response?.data?.message || `Không thể ${actionLabel} tài khoản.`);
    }
  };

  const openUserForm = (customer) => {
    setEditingUser(customer);
    setUserForm({ name: customer.name || '', phone: customer.phone || '', address: customer.address || '' });
    setUserFormError('');
  };

  const closeUserForm = () => {
    setEditingUser(null);
    setUserForm({ name: '', phone: '', address: '' });
    setUserFormError('');
  };

  const handleUpdateUserInfo = async (event) => {
    event.preventDefault();
    setUserFormError('');

    const trimmedName = userForm.name.trim();
    const trimmedPhone = userForm.phone.trim();

    if (!trimmedName || trimmedName.length < 2) {
      setUserFormError('Tên người dùng phải có ít nhất 2 ký tự.');
      return;
    }
    if (trimmedPhone && !/^[0-9]{10,11}$/.test(trimmedPhone)) {
      setUserFormError('Số điện thoại không hợp lệ (10-11 số).');
      return;
    }

    setSaving(true);
    try {
      const { data } = await axiosClient.put(`/admin/users/${editingUser._id}`, {
        name: trimmedName,
        phone: trimmedPhone,
        address: userForm.address.trim(),
      });
      setUsers((current) => current.map((item) => (item._id === editingUser._id ? { ...item, ...data } : item)));
      toast.success(`Đã cập nhật thông tin tài khoản ${data.name}.`);
      closeUserForm();
    } catch (error) {
      setUserFormError(error.response?.data?.message || 'Không thể cập nhật thông tin.');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !stats) {
    return (
      <div className="min-h-screen bg-[#F7F9F6] flex flex-col items-center justify-center p-6 text-[#17231D]">
        <div className="w-full max-w-md rounded-2xl border border-[#E8EEE9] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F5EE] text-[#16845B]">
            <RefreshCw className="animate-spin" size={26} />
          </div>
          <h2 className="text-lg font-bold text-[#17231D]">Đang khởi tạo hệ thống quản trị...</h2>
          <p className="mt-1 text-xs text-[#758278]">FoodCare AI-Integrated Healthy Food Platform</p>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F9F6] p-6 text-[#17231D]">
        <div className="w-full max-w-md rounded-2xl border border-[#E8EEE9] bg-white p-8 text-center shadow-lg">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <ShieldAlert size={28} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17231D]">Khu vực Quản trị</h1>
          <p className="mt-2 text-sm text-[#758278]">
            Bạn cần đăng nhập bằng tài khoản Quản trị viên để truy cập bảng điều khiển FoodCare.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={() => navigate('/login', { state: { from: '/admin' } })}
              className="flex-1 rounded-xl bg-[#16845B] py-2.5 px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#116344] transition-colors"
            >
              Đăng nhập ngay
            </button>
            <button
              onClick={() => navigate('/')}
              className="flex-1 rounded-xl border border-[#E8EEE9] py-2.5 px-4 text-sm font-semibold text-[#17231D] hover:bg-slate-50 transition-colors"
            >
              Về trang chủ
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F9F6] text-[#17231D] font-sans antialiased flex">
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col bg-white border-r border-[#E8EEE9] transition-all duration-300 ease-in-out lg:static ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${sidebarCollapsed ? 'w-[76px]' : 'w-[264px]'}`}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-[#E8EEE9]">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <img
              src="/logo.png"
              alt="FoodCare Logo"
              className="h-10 w-10 shrink-0 object-contain drop-shadow-xs transition-transform hover:scale-105 cursor-pointer"
              onClick={() => navigate('/')}
            />
            {!sidebarCollapsed && (
              <div className="min-w-0 transition-opacity duration-200">
                <div className="flex items-center gap-1.5">
                  <span className="text-base font-black tracking-tight text-[#17231D]">FoodCare</span>
                  <span className="rounded-md bg-[#E8F5EE] px-1.5 py-0.5 text-[10px] font-bold text-[#16845B]">
                    PRO
                  </span>
                </div>
                <p className="text-[11px] font-medium text-[#758278] truncate">Hệ thống quản trị</p>
              </div>
            )}
          </div>

          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg text-[#758278] hover:bg-[#F7F9F6] hover:text-[#17231D] transition-colors"
            title={sidebarCollapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>

          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="lg:hidden flex h-8 w-8 items-center justify-center rounded-lg text-[#758278] hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div className={`px-2 mb-2 text-[10px] font-bold uppercase tracking-wider text-[#758278] ${sidebarCollapsed ? 'hidden' : 'block'}`}>
            Quản trị chính
          </div>
          {tabs.slice(0, 5).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setMobileSidebarOpen(false);
                }}
                title={sidebarCollapsed ? tab.label : undefined}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#E8F5EE] text-[#116344] font-semibold shadow-xs'
                    : 'text-[#758278] hover:bg-[#F7F9F6] hover:text-[#17231D]'
                } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon
                  size={19}
                  className={`shrink-0 transition-transform ${isActive ? 'text-[#16845B]' : 'text-[#758278] group-hover:text-[#17231D]'}`}
                />
                {!sidebarCollapsed && <span className="truncate">{tab.label}</span>}

                {tab.id === 'orders' && pendingOrdersCount > 0 && (
                  <span
                    className={`flex h-5 min-w-[20px] items-center justify-center rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white shadow-xs ${
                      sidebarCollapsed ? 'absolute top-1 right-1 h-2.5 w-2.5 min-w-0 p-0 ring-2 ring-white' : 'ml-auto'
                    }`}
                  >
                    {!sidebarCollapsed && pendingOrdersCount}
                  </span>
                )}
              </button>
            );
          })}

          <div className={`pt-4 px-2 mb-2 text-[10px] font-bold uppercase tracking-wider text-[#758278] ${sidebarCollapsed ? 'hidden' : 'block'}`}>
            Cài đặt &amp; Tiện ích
          </div>
          {tabs.slice(5).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  if (tab.id === 'public_menu') navigate('/');
                  else setActiveTab(tab.id);
                  setMobileSidebarOpen(false);
                }}
                title={sidebarCollapsed ? tab.label : undefined}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#E8F5EE] text-[#116344] font-semibold'
                    : 'text-[#758278] hover:bg-[#F7F9F6] hover:text-[#17231D]'
                } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon
                  size={19}
                  className={`shrink-0 transition-transform ${isActive ? 'text-[#16845B]' : 'text-[#758278] group-hover:text-[#17231D]'}`}
                />
                {!sidebarCollapsed && <span className="truncate">{tab.label}</span>}

                {tab.id === 'notifications' && unreadNotifications > 0 && (
                  <span
                    className={`flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white shadow-xs ${
                      sidebarCollapsed ? 'absolute top-1 right-1 h-2.5 w-2.5 min-w-0 p-0 ring-2 ring-white' : 'ml-auto'
                    }`}
                  >
                    {!sidebarCollapsed && unreadNotifications}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="p-3 border-t border-[#E8EEE9]">
          <div
            className={`flex items-center gap-3 p-2 rounded-xl bg-[#F7F9F6] border border-[#E8EEE9]/60 ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
          >
            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-white bg-slate-200 shadow-xs">
              <img
                src={user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop'}
                alt={user?.name || 'Admin'}
                className="h-full w-full object-cover"
              />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-[#17231D]">{user?.name || 'Quản trị viên'}</p>
                <p className="truncate text-[10px] text-[#758278]">{user?.email || 'admin@foodcare.vn'}</p>
              </div>
            )}
            {!sidebarCollapsed && (
              <button
                onClick={handleLogout}
                title="Đăng xuất"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#758278] hover:bg-white hover:text-rose-600 transition-colors shadow-2xs"
              >
                <LogOut size={15} />
              </button>
            )}
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E8EEE9] bg-white/95 backdrop-blur-md px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-[#E8EEE9] text-[#758278] hover:bg-slate-50"
            >
              <Menu size={18} />
            </button>

            <div className="flex items-center gap-2 text-xs font-medium text-[#758278]">
              <span className="hidden sm:inline">Hệ thống</span>
              <span className="hidden sm:inline">/</span>
              <span className="text-[#17231D] font-semibold capitalize">
                {tabs.find((t) => t.id === activeTab)?.label || 'Bảng điều khiển'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('notifications')}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8EEE9] bg-white text-[#758278] hover:text-[#17231D] hover:bg-[#F7F9F6] transition-colors shadow-2xs"
              title="Thông báo"
            >
              <Bell size={17} />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                  {unreadNotifications}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('profile')}
              className="flex items-center gap-2 pl-2 border-l border-[#E8EEE9]"
            >
              <div className="h-8 w-8 rounded-lg overflow-hidden border border-[#E8EEE9] bg-slate-100">
                <img
                  src={user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop'}
                  alt={user?.name || 'Admin'}
                  className="h-full w-full object-cover"
                />
              </div>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewTab
              user={user}
              overviewTimeRange={overviewTimeRange}
              setOverviewTimeRange={setOverviewTimeRange}
              overviewStats={overviewStats}
              revenueToday={revenueToday}
              stats={stats}
              pendingOrdersCount={pendingOrdersCount}
              adminMetrics={adminMetrics}
              categories={categories}
              orders={orders}
              topSellingFoods={topSellingFoods}
              setActiveTab={setActiveTab}
              setStatusFilter={setStatusFilter}
              setAvailabilityFilter={setAvailabilityFilter}
              setSelectedOrder={setSelectedOrder}
            />
          )}

          <Suspense fallback={<TabLoadingFallback />}>
            {activeTab === 'orders' && (
              <OrdersTab
                statusFilter={statusFilter}
                setStatusFilter={setStatusFilter}
                orderStatusCounts={orderStatusCounts}
                orderSearchTerm={orderSearchTerm}
                setOrderSearchTerm={setOrderSearchTerm}
                orderPaymentStatusFilter={orderPaymentStatusFilter}
                setOrderPaymentStatusFilter={setOrderPaymentStatusFilter}
                orderPaymentMethodFilter={orderPaymentMethodFilter}
                setOrderPaymentMethodFilter={setOrderPaymentMethodFilter}
                filteredOrders={filteredOrders}
                handleUpdatePaymentStatus={handleUpdatePaymentStatus}
                handleUpdateStatus={handleUpdateStatus}
                setSelectedOrder={setSelectedOrder}
              />
            )}

            {activeTab === 'foods' && (
              <FoodsTab
                setIsCategoryModalOpen={setIsCategoryModalOpen}
                openFoodForm={openFoodForm}
                categorySummaries={categorySummaries}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
                foodSearchTerm={foodSearchTerm}
                setFoodSearchTerm={setFoodSearchTerm}
                availabilityFilter={availabilityFilter}
                setAvailabilityFilter={setAvailabilityFilter}
                filteredFoods={filteredFoods}
                handleToggleAvailability={handleToggleAvailability}
                handleDeleteFood={handleDeleteFood}
              />
            )}

            {activeTab === 'customers' && (
              <UsersTab
                customerNameFilter={customerNameFilter}
                setCustomerNameFilter={setCustomerNameFilter}
                filteredUsers={filteredUsers}
                openUserForm={openUserForm}
                handleToggleUserBlock={handleToggleUserBlock}
              />
            )}

            {activeTab === 'revenue' && (
              <RevenueTab
                revenueFilterType={revenueFilterType}
                setRevenueFilterType={setRevenueFilterType}
                revenueFilterDate={revenueFilterDate}
                setRevenueFilterDate={setRevenueFilterDate}
                revenueFilterMonth={revenueFilterMonth}
                setRevenueFilterMonth={setRevenueFilterMonth}
                revenueFilterYear={revenueFilterYear}
                setRevenueFilterYear={setRevenueFilterYear}
                revenueStats={revenueStats}
                periodPaidOrders={periodPaidOrders}
                setSelectedOrder={setSelectedOrder}
              />
            )}

            {activeTab === 'notifications' && (
              <NotificationsTab
                notifications={notifications}
                unreadNotifications={unreadNotifications}
                notificationFilter={notificationFilter}
                setNotificationFilter={setNotificationFilter}
                handleMarkAllNotificationsAsRead={handleMarkAllNotificationsAsRead}
                handleClearAllNotifications={handleClearAllNotifications}
                handleOpenNotification={handleOpenNotification}
                handleDeleteNotification={handleDeleteNotification}
                getNotificationFoodId={getNotificationFoodId}
              />
            )}

            {activeTab === 'ai_logs' && (
              <AILogsTab
                aiLogs={aiLogs}
                aiLogsLoading={aiLogsLoading}
                aiTopicFilter={aiTopicFilter}
                setAiTopicFilter={setAiTopicFilter}
                aiSearchTerm={aiSearchTerm}
                setAiSearchTerm={setAiSearchTerm}
                fetchAILogs={fetchAILogs}
                handleClearAllAILogs={handleClearAllAILogs}
                handleDeleteAILog={handleDeleteAILog}
                deletingAILogId={deletingAILogId}
                setSelectedAILog={setSelectedAILog}
              />
            )}

            {activeTab === 'profile' && (
              <AdminProfileTab
                user={user}
                avatarInputRef={avatarInputRef}
                avatarUploading={avatarUploading}
                handleAdminAvatarChange={handleAdminAvatarChange}
                adminProfileForm={adminProfileForm}
                setAdminProfileForm={setAdminProfileForm}
                handleAdminProfileUpdate={handleAdminProfileUpdate}
                adminPasswordForm={adminPasswordForm}
                setAdminPasswordForm={setAdminPasswordForm}
                handleAdminPasswordChange={handleAdminPasswordChange}
              />
            )}
          </Suspense>
        </main>
      </div>

      {(selectedAILog || selectedOrder || editingFood !== null || isCategoryModalOpen || editingUser) && (
        <Suspense fallback={null}>
          <AdminModals
            selectedAILog={selectedAILog}
            setSelectedAILog={setSelectedAILog}
            handleDeleteAILog={handleDeleteAILog}
            selectedOrder={selectedOrder}
            setSelectedOrder={setSelectedOrder}
            handleUpdateStatus={handleUpdateStatus}
            handleUpdatePaymentStatus={handleUpdatePaymentStatus}
            editingFood={editingFood}
            closeFoodForm={closeFoodForm}
            handleSaveFood={handleSaveFood}
            foodForm={foodForm}
            setFoodForm={setFoodForm}
            categories={categories}
            foodImageInputRef={foodImageInputRef}
            handleFoodImageUpload={handleFoodImageUpload}
            foodImageUploading={foodImageUploading}
            saving={saving}
            isCategoryModalOpen={isCategoryModalOpen}
            setIsCategoryModalOpen={setIsCategoryModalOpen}
            handleCreateCategory={handleCreateCategory}
            categoryForm={categoryForm}
            setCategoryForm={setCategoryForm}
            editingUser={editingUser}
            closeUserForm={closeUserForm}
            handleUpdateUserInfo={handleUpdateUserInfo}
            userForm={userForm}
            setUserForm={setUserForm}
            userFormError={userFormError}
          />
        </Suspense>
      )}
    </div>
  );
};

export default AdminDashboard;
