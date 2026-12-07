import {
  ChevronRight,
  ClipboardList,
  Clock,
  DollarSign,
  Eye,
  EyeOff,
  Package,
  Truck,
  Users,
} from 'lucide-react';
import { formatCurrency, formatDate, getTimeGreeting } from './adminConstants';
import { KpiCard, OperationalTile, StatusBadge } from './AdminSharedUI';

const OverviewTab = ({
  user,
  overviewTimeRange,
  setOverviewTimeRange,
  overviewStats,
  revenueToday,
  stats,
  pendingOrdersCount,
  adminMetrics,
  categories,
  orders,
  topSellingFoods,
  setActiveTab,
  setStatusFilter,
  setAvailabilityFilter,
  setSelectedOrder,
}) => (
  <div className="space-y-6">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#E8EEE9] bg-white p-5 sm:p-6 shadow-xs">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#17231D]">
            {getTimeGreeting()}, {user?.name?.split(' ')?.[0] || 'Admin'} 👋
          </h1>
        </div>
        <p className="mt-1 text-sm text-[#758278]">
          Đây là tình hình hoạt động của hệ thống FoodCare hôm nay.
        </p>
      </div>

      <div className="flex items-center gap-2 self-start sm:self-center">
        <div className="inline-flex rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] p-1 text-xs font-semibold text-[#758278]">
          {[
            { id: 'today', label: 'Hôm nay' },
            { id: 'week', label: '7 ngày qua' },
            { id: 'month', label: 'Tháng này' },
          ].map((range) => (
            <button
              key={range.id}
              onClick={() => setOverviewTimeRange(range.id)}
              className={`rounded-lg px-3 py-1.5 transition-all ${
                overviewTimeRange === range.id
                  ? 'bg-white text-[#16845B] shadow-2xs font-bold'
                  : 'hover:text-[#17231D]'
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>
    </div>

    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard
        label="Tổng doanh thu"
        value={formatCurrency(overviewStats.revenue)}
        subtext={overviewTimeRange === 'today' ? `Hôm nay: ${formatCurrency(revenueToday)}` : `So với tổng: ${formatCurrency(stats?.totalRevenue || 0)}`}
        icon={DollarSign}
        badge="Ghi nhận"
        tone="green"
      />
      <KpiCard
        label="Đơn hàng"
        value={overviewStats.ordersCount.toLocaleString('vi-VN')}
        subtext={`Trong tổng ${stats?.totalOrders || 0} đơn`}
        icon={ClipboardList}
        badge={pendingOrdersCount > 0 ? `${pendingOrdersCount} chờ duyệt` : 'Đang hoạt động'}
        tone="orange"
      />
      <KpiCard
        label={overviewTimeRange === 'today' ? 'Khách hàng mới' : 'Khách hàng'}
        value={overviewStats.usersCount.toLocaleString('vi-VN')}
        subtext={`Trong tổng ${stats?.totalUsers || 0} KH`}
        icon={Users}
        badge="Người dùng"
        tone="blue"
      />
      <KpiCard
        label="Món trong thực đơn"
        value={(stats?.totalFoods || 0).toLocaleString('vi-VN')}
        subtext={`${adminMetrics.hiddenFoods} món đang tạm ẩn`}
        icon={Package}
        badge={`${categories.length} danh mục`}
        tone="purple"
      />
    </div>

    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <OperationalTile
        icon={Clock}
        label="Đơn chờ xác nhận"
        value={pendingOrdersCount}
        unit="đơn"
        tone="amber"
        actionText="Xử lý ngay"
        onClick={() => {
          setStatusFilter('pending');
          setActiveTab('orders');
        }}
      />
      <OperationalTile
        icon={Truck}
        label="Đơn đang vận chuyển"
        value={adminMetrics.shippingOrders}
        unit="đơn"
        tone="cyan"
        actionText="Kiểm tra"
        onClick={() => {
          setStatusFilter('shipping');
          setActiveTab('orders');
        }}
      />
      <OperationalTile
        icon={EyeOff}
        label="Món tạm ngưng bán"
        value={adminMetrics.hiddenFoods}
        unit="món"
        tone="rose"
        actionText="Quản lý"
        onClick={() => {
          setAvailabilityFilter('hidden');
          setActiveTab('foods');
        }}
      />
      <OperationalTile
        icon={DollarSign}
        label="Giá trị đơn trung bình"
        value={formatCurrency(adminMetrics.averageOrder)}
        unit=""
        tone="emerald"
        actionText="Chi tiết"
        onClick={() => setActiveTab('revenue')}
      />
    </div>

    <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
      <div className="rounded-2xl border border-[#E8EEE9] bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-[#E8EEE9] px-6 py-4">
          <div>
            <h3 className="font-bold text-base text-[#17231D]">Đơn hàng mới nhất</h3>
            <p className="text-xs text-[#758278]">Cập nhật theo thời gian thực</p>
          </div>
          <button
            onClick={() => setActiveTab('orders')}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#16845B] hover:text-[#116344] transition-colors"
          >
            Xem tất cả ({orders.length}) <ChevronRight size={14} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E8EEE9] bg-[#F7F9F6] text-[11px] font-bold uppercase tracking-wider text-[#758278]">
              <tr>
                <th className="px-5 py-3">Mã đơn</th>
                <th className="px-5 py-3">Khách hàng</th>
                <th className="px-5 py-3">Thời gian</th>
                <th className="px-5 py-3 text-right">Tổng tiền</th>
                <th className="px-5 py-3 text-center">Trạng thái</th>
                <th className="px-5 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EEE9]/60">
              {(stats?.recentOrders || orders.slice(0, 5)).map((order) => (
                <tr key={order._id} className="hover:bg-[#F7F9F6]/60 transition-colors">
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#17231D]">
                    #{order._id?.slice(-6)?.toUpperCase()}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-xs text-[#17231D]">{order.user?.name || 'Khách'}</p>
                    <p className="text-[11px] text-[#758278]">{order.phone || '—'}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#758278]">
                    {formatDate(order.createdAt)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-bold text-xs text-[#17231D]">
                    {formatCurrency(order.totalAmount)}
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <StatusBadge status={order.orderStatus} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      onClick={() => setSelectedOrder(order)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8EEE9] px-2.5 text-xs font-semibold text-[#17231D] hover:bg-[#E8F5EE] hover:text-[#116344] transition-colors"
                    >
                      <Eye size={13} /> Xem
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E8EEE9] bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-[#E8EEE9] px-6 py-4">
          <div>
            <h3 className="font-bold text-base text-[#17231D]">Món bán chạy</h3>
            <p className="text-xs text-[#758278]">Xếp hạng theo số lượng đã bán</p>
          </div>
          <button
            onClick={() => setActiveTab('foods')}
            className="text-xs font-bold text-[#16845B] hover:text-[#116344]"
          >
            Thực đơn
          </button>
        </div>

        <div className="divide-y divide-[#E8EEE9]/60 p-2">
          {topSellingFoods.length > 0 ? (
            topSellingFoods.map((food, index) => (
              <div key={food._id} className="flex items-center gap-3.5 p-3 rounded-xl hover:bg-[#F7F9F6] transition-colors">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                    index === 0
                      ? 'bg-amber-100 text-amber-800'
                      : index === 1
                      ? 'bg-slate-200 text-slate-700'
                      : index === 2
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-[#F7F9F6] text-[#758278]'
                  }`}
                >
                  {index + 1}
                </span>
                <img
                  src={food.images?.[0] || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=200&auto=format&fit=crop'}
                  alt={food.name}
                  className="h-11 w-11 shrink-0 rounded-xl object-cover border border-[#E8EEE9]"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-[#17231D]">{food.name}</p>
                  <p className="text-[11px] text-[#758278]">{food.category?.name || 'Thực đơn'}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-[#16845B]">{food.computedSoldCount} phần</p>
                  <p className="text-[10px] text-[#758278]">{formatCurrency(food.price)}</p>
                </div>
              </div>
            ))
          ) : (
            <p className="py-8 text-center text-xs text-[#758278]">Chưa có dữ liệu thống kê món bán chạy.</p>
          )}
        </div>
      </div>
    </div>
  </div>
);

export default OverviewTab;
