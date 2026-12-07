import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  Camera,
  Gift,
  History,
  Search,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import { io } from 'socket.io-client';
import { toast } from 'react-toastify';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import axiosClient from '../api/axiosClient';
import { compressImageClient } from '../utils/imageCompression';
import VietQrModal from '../components/VietQrModal';
import { getOrderUserId, statusLabels } from '../components/profile/profileConstants';
import { OrdersSection } from '../components/profile/OrderTrackingCard';
import ProfileInfoTab from '../components/profile/ProfileInfoTab';
import ProfileHealthTab from '../components/profile/ProfileHealthTab';
import ProfileOffersTab from '../components/profile/ProfileOffersTab';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const { reorder } = useCart();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef(null);
  const initialTab = ['info', 'health', 'offers', 'tracking', 'history'].includes(searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'health';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [editing, setEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [selectedBankOrderForQr, setSelectedBankOrderForQr] = useState(null);
  const [isBankQrModalOpen, setIsBankQrModalOpen] = useState(false);
  const [historyFilter, setHistoryFilter] = useState('all');
  const [historySearch, setHistorySearch] = useState('');
  const [trackingSearch, setTrackingSearch] = useState('');
  const setMessage = (msg) => toast.info(msg);

  const handleOpenBankQr = (order) => {
    setSelectedBankOrderForQr(order);
    setIsBankQrModalOpen(true);
  };

  const [healthData, setHealthData] = useState({
    age: user?.healthProfile?.age || '',
    gender: user?.healthProfile?.gender || 'male',
    weight: user?.healthProfile?.weight || '',
    height: user?.healthProfile?.height || '',
    activityLevel: user?.healthProfile?.activityLevel || 'sedentary',
    goal: user?.healthProfile?.goal || 'maintain',
    dietType: user?.healthProfile?.dietType || 'Bình thường',
    allergies: user?.healthProfile?.allergies?.join(', ') || '',
    conditions: user?.healthProfile?.conditions?.join(', ') || '',
  });
  const [infoData, setInfoData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  useEffect(() => {
    const syncHealthData = setTimeout(() => {
      setHealthData({
        age: user?.healthProfile?.age || '',
        gender: user?.healthProfile?.gender || 'male',
        weight: user?.healthProfile?.weight || '',
        height: user?.healthProfile?.height || '',
        activityLevel: user?.healthProfile?.activityLevel || 'sedentary',
        goal: user?.healthProfile?.goal || 'maintain',
        dietType: user?.healthProfile?.dietType || 'Bình thường',
        allergies: user?.healthProfile?.allergies?.join(', ') || '',
        conditions: user?.healthProfile?.conditions?.join(', ') || '',
      });
    }, 0);

    return () => clearTimeout(syncHealthData);
  }, [user?.healthProfile]);

  useEffect(() => {
    const syncInfoData = setTimeout(() => {
      setInfoData({
        name: user?.name || '',
        phone: user?.phone || '',
        address: user?.address || '',
      });
    }, 0);

    return () => clearTimeout(syncInfoData);
  }, [user?.name, user?.phone, user?.address]);

  useEffect(() => {
    if (!user?._id) return undefined;

    let ignoreRequest = false;
    const controller = new AbortController();

    const fetchOrders = async () => {
      try {
        const { data } = await axiosClient.get('/orders/my-orders', { signal: controller.signal });
        if (!ignoreRequest) setOrders(data);
      } catch (error) {
        if (!ignoreRequest && error.name !== 'CanceledError' && error.code !== 'ERR_CANCELED') {
          setMessage(error.response?.data?.message || 'Không thể tải đơn hàng.');
        }
      } finally {
        if (!ignoreRequest) setOrdersLoading(false);
      }
    };

    const fetchUserData = async () => {
      try {
        const { data } = await axiosClient.get('/auth/me', { signal: controller.signal });
        if (!ignoreRequest) {
          updateUser({ totalSpent: data.totalSpent, tier: data.tier });
        }
      } catch (error) {
        if (!ignoreRequest && error.name !== 'CanceledError' && error.code !== 'ERR_CANCELED') {
          console.error('Lỗi khi cập nhật thông tin thành viên:', error);
        }
      }
    };

    fetchOrders();
    fetchUserData();

    return () => {
      ignoreRequest = true;
      controller.abort();
    };
  }, [user?._id, updateUser]);

  useEffect(() => {
    if (!user?._id) return undefined;

    const baseUrl = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '') : '';
    const token = localStorage.getItem('token');
    if (!token) return undefined;
    const socket = io(baseUrl || window.location.origin, {
      auth: { token },
    });

    const upsertOwnOrder = (incomingOrder) => {
      if (getOrderUserId(incomingOrder) !== user._id) return;

      setOrders((current) => {
        const exists = current.some((order) => order._id === incomingOrder._id);
        if (exists) {
          return current.map((order) => (order._id === incomingOrder._id ? incomingOrder : order));
        }
        return [incomingOrder, ...current];
      });
    };

    socket.on('newOrder', upsertOwnOrder);
    socket.on('orderUpdated', upsertOwnOrder);

    return () => {
      socket.disconnect();
    };
  }, [user?._id]);

  const trackingOrders = useMemo(
    () => orders.filter((order) => ['pending', 'confirmed', 'preparing', 'shipping'].includes(order.orderStatus)),
    [orders],
  );

  const cleanTrackingSearchQuery = useMemo(
    () => trackingSearch.trim().toLowerCase().replace(/^#/, ''),
    [trackingSearch],
  );

  const filteredTrackingOrders = useMemo(() => {
    if (!cleanTrackingSearchQuery) return trackingOrders;
    return trackingOrders.filter(
      (order) =>
        order._id.toLowerCase().includes(cleanTrackingSearchQuery) ||
        order._id.slice(-8).toLowerCase().includes(cleanTrackingSearchQuery) ||
        order.items.some((item) => item.name.toLowerCase().includes(cleanTrackingSearchQuery)),
    );
  }, [trackingOrders, cleanTrackingSearchQuery]);

  const cleanSearchQuery = useMemo(
    () => historySearch.trim().toLowerCase().replace(/^#/, ''),
    [historySearch],
  );

  const historyOrders = useMemo(() => {
    const finished = orders.filter((order) => ['completed', 'cancelled'].includes(order.orderStatus));
    const filtered = historyFilter === 'all' ? finished : finished.filter((order) => order.orderStatus === historyFilter);
    if (!cleanSearchQuery) return filtered;
    return filtered.filter(
      (order) =>
        order._id.toLowerCase().includes(cleanSearchQuery) ||
        order._id.slice(-8).toLowerCase().includes(cleanSearchQuery) ||
        order.items.some((item) => item.name.toLowerCase().includes(cleanSearchQuery)),
    );
  }, [orders, historyFilter, cleanSearchQuery]);

  const matchedInTracking = useMemo(() => {
    if (!cleanSearchQuery) return null;
    return trackingOrders.find(
      (order) =>
        order._id.toLowerCase().includes(cleanSearchQuery) ||
        order._id.slice(-8).toLowerCase().includes(cleanSearchQuery) ||
        order.items.some((item) => item.name.toLowerCase().includes(cleanSearchQuery)),
    );
  }, [trackingOrders, cleanSearchQuery]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleUpdate = async (event) => {
    event.preventDefault();

    if (!healthData.age || !healthData.weight || !healthData.height) {
      setMessage('Vui lòng nhập tuổi, cân nặng và chiều cao.');
      return;
    }

    try {
      const conditions = healthData.conditions
        ? healthData.conditions.split(',').map((item) => item.trim()).filter(Boolean)
        : [];
      const allergies = healthData.allergies
        ? healthData.allergies.split(',').map((item) => item.trim()).filter(Boolean)
        : [];

      const { data } = await axiosClient.put('/auth/health-profile', {
        ...healthData,
        conditions,
        allergies,
      });
      updateUser({ healthProfile: data });
      setMessage('Đã cập nhật hồ sơ sức khỏe và tự động tính toán lại chỉ số dinh dưỡng.');
      setEditing(false);
    } catch {
      setMessage('Cập nhật hồ sơ sức khỏe thất bại.');
    }
  };

  const handleAvatarChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const compressed = await compressImageClient(file, { maxWidth: 400, quality: 0.85 });
      const formData = new FormData();
      formData.append('image', compressed);

      const { data } = await axiosClient.post('/upload/avatar', formData);
      await axiosClient.put('/auth/profile', { avatar: data.url });
      updateUser({ avatar: data.url });
      setMessage('Đã cập nhật ảnh đại diện.');
    } catch {
      setMessage('Không thể tải ảnh đại diện.');
    } finally {
      setUploading(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setMessage('Mật khẩu xác nhận không khớp.');
      return;
    }

    try {
      const { data } = await axiosClient.put('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setMessage(data.message || 'Đã thay đổi mật khẩu thành công.');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Không thể thay đổi mật khẩu.');
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Bạn muốn hủy đơn hàng này?')) return;

    try {
      const { data } = await axiosClient.put(`/orders/${orderId}/cancel`);
      setOrders((current) => current.map((order) => (order._id === orderId ? data : order)));
      setMessage('Đã hủy đơn hàng.');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Không thể hủy đơn hàng.');
    }
  };

  const handleReorder = (orderItems) => {
    reorder(orderItems);
    navigate('/cart');
  };

  const handleUpdateInfo = async (event) => {
    event.preventDefault();
    try {
      const { data } = await axiosClient.put('/auth/profile', infoData);
      updateUser(data);
      setMessage('Đã cập nhật thông tin cá nhân.');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Không thể cập nhật thông tin cá nhân.');
    }
  };

  const tabs = [
    { id: 'info', label: 'Thông tin cá nhân', icon: User },
    { id: 'health', label: 'Hồ sơ sức khỏe', icon: Activity },
    { id: 'offers', label: 'Ưu đãi của tôi', icon: Gift },
    { id: 'tracking', label: 'Theo dõi đơn hàng', icon: Truck, count: trackingOrders.length },
    { id: 'history', label: 'Lịch sử mua hàng', icon: History, count: orders.filter((order) => ['completed', 'cancelled'].includes(order.orderStatus)).length },
  ];

  return (
    <div className="container mx-auto min-h-[70vh] px-4 py-10 md:px-12">
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-5">
          <div className="rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-3d">
            <div className="group relative mx-auto mb-4 h-32 w-32 rounded-full border-4 border-primary/20 p-1">
              <img src={user?.avatar || 'https://via.placeholder.com/150'} alt="Avatar" className="h-full w-full rounded-full object-cover" />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`absolute inset-1 flex items-center justify-center rounded-full bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100 ${uploading ? 'opacity-100' : ''}`}
              >
                {uploading ? <span className="h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <Camera size={28} />}
              </button>
              <input ref={fileInputRef} type="file" onChange={handleAvatarChange} accept="image/*" className="hidden" />
            </div>
            <h2 className="text-2xl font-bold">{user?.name}</h2>
            <p className="mb-6 text-gray-500">{user?.email}</p>
            <div className="inline-flex items-center gap-2 rounded-full bg-primary-light/50 px-4 py-2 text-sm font-semibold text-primary">
              <User size={16} />
              {user?.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}
            </div>
          </div>

          <div className="rounded-3xl border border-gray-100 bg-white p-3 shadow-sm">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left font-bold transition ${
                    isActive ? 'bg-dark text-white' : 'text-gray-600 hover:bg-gray-50 hover:text-dark'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon size={18} />
                    {tab.label}
                  </span>
                  {typeof tab.count === 'number' && (
                    <span className={`rounded-full px-2 py-0.5 text-xs ${isActive ? 'bg-white text-dark' : 'bg-gray-100 text-gray-600'}`}>{tab.count}</span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        <main className="space-y-5">
          {activeTab === 'info' && (
            <ProfileInfoTab
              userEmail={user?.email}
              infoData={infoData}
              setInfoData={setInfoData}
              onSubmitInfo={handleUpdateInfo}
              passwordForm={passwordForm}
              setPasswordForm={setPasswordForm}
              onSubmitPassword={handleChangePassword}
            />
          )}

          {activeTab === 'health' && (
            <ProfileHealthTab
              healthProfile={user?.healthProfile}
              healthData={healthData}
              setHealthData={setHealthData}
              editing={editing}
              setEditing={setEditing}
              onSubmitHealth={handleUpdate}
            />
          )}

          {activeTab === 'offers' && (
            <ProfileOffersTab tier={user?.tier} totalSpent={user?.totalSpent || 0} />
          )}

          {activeTab === 'tracking' && (
            <section className="space-y-4">
              <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-2xl font-bold text-dark">Theo dõi đơn hàng</h3>
                  <p className="text-sm text-gray-500">Các đơn đang chờ xác nhận, đang chuẩn bị hoặc đang giao.</p>
                </div>

                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={trackingSearch}
                    onChange={(e) => setTrackingSearch(e.target.value)}
                    placeholder="Tìm mã đơn hoặc tên món..."
                    className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-9 pr-9 text-sm outline-none focus:border-primary sm:w-60"
                  />
                  {trackingSearch && (
                    <button
                      onClick={() => setTrackingSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <XCircle size={15} />
                    </button>
                  )}
                </div>
              </div>

              {trackingSearch && (
                <p className="text-sm text-gray-500 px-2">
                  Tìm thấy <span className="font-bold text-dark">{filteredTrackingOrders.length}</span> đơn hàng đang xử lý cho &quot;<span className="text-primary">{trackingSearch}</span>&quot;
                </p>
              )}

              <OrdersSection
                title=""
                loading={ordersLoading}
                orders={filteredTrackingOrders}
                emptyTitle={trackingSearch ? 'Không tìm thấy đơn hàng đang xử lý' : 'Bạn chưa có đơn hàng đang xử lý'}
                emptyDescription={trackingSearch ? 'Thử tìm bằng tên món ăn hoặc 8 ký tự cuối mã đơn.' : 'Các đơn chờ xác nhận, đang chuẩn bị hoặc đang giao sẽ xuất hiện tại đây.'}
                onCancelOrder={handleCancelOrder}
                onViewBankQr={handleOpenBankQr}
              />
            </section>
          )}

          {activeTab === 'history' && (
            <section className="space-y-4">
              <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h3 className="text-2xl font-bold text-dark">Lịch sử mua hàng</h3>
                    <p className="text-sm text-gray-500">Xem lại các đơn đã hoàn thành hoặc đã hủy.</p>
                  </div>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative">
                      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={historySearch}
                        onChange={(e) => setHistorySearch(e.target.value)}
                        placeholder="Tìm mã đơn hoặc tên món..."
                        className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-9 pr-9 text-sm outline-none focus:border-primary sm:w-60"
                      />
                      {historySearch && (
                        <button
                          onClick={() => setHistorySearch('')}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          <XCircle size={15} />
                        </button>
                      )}
                    </div>

                    <select
                      value={historyFilter}
                      onChange={(event) => setHistoryFilter(event.target.value)}
                      className="h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold outline-none focus:border-primary"
                    >
                      <option value="all">Tất cả lịch sử</option>
                      <option value="completed">Đơn hoàn thành</option>
                      <option value="cancelled">Đơn đã hủy</option>
                    </select>
                  </div>
                </div>

                {historySearch && (
                  <p className="mt-3 text-sm text-gray-500">
                    Tìm thấy <span className="font-bold text-dark">{historyOrders.length}</span> đơn hàng cho &quot;<span className="text-primary">{historySearch}</span>&quot;
                  </p>
                )}
              </div>

              {matchedInTracking && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 shrink-0">
                      <Truck size={20} />
                    </div>
                    <div>
                      <p className="font-bold text-amber-900">
                        Tìm thấy đơn hàng #{matchedInTracking._id.slice(-8).toUpperCase()} trong mục &quot;Theo dõi đơn hàng&quot;
                      </p>
                      <p className="text-amber-700 text-xs mt-0.5">
                        Đơn này đang ở trạng thái: <span className="font-bold text-amber-800">{statusLabels[matchedInTracking.orderStatus]}</span> (chưa hoàn tất nên không nằm trong Lịch sử mua hàng).
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('tracking')}
                    className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 transition shrink-0 shadow-sm"
                  >
                    Xem đơn hàng này ngay
                  </button>
                </div>
              )}

              <OrdersSection
                title=""
                loading={ordersLoading}
                orders={historyOrders}
                emptyTitle={historySearch ? 'Không tìm thấy đơn hàng' : 'Chưa có lịch sử mua hàng'}
                emptyDescription={historySearch ? 'Thử tìm bằng tên món ăn hoặc 8 ký tự cuối mã đơn.' : 'Khi đơn hoàn thành hoặc bị hủy, hệ thống sẽ lưu lại tại đây.'}
                onCancelOrder={handleCancelOrder}
                onReorder={handleReorder}
                onViewBankQr={handleOpenBankQr}
              />
            </section>
          )}
        </main>
      </div>

      <VietQrModal
        isOpen={isBankQrModalOpen}
        onClose={() => setIsBankQrModalOpen(false)}
        order={selectedBankOrderForQr}
        onComplete={() => {
          toast.success('FoodCare đã ghi nhận. Nhân viên sẽ kiểm tra thanh toán ngay!');
          setIsBankQrModalOpen(false);
        }}
      />
    </div>
  );
};

export default Profile;
