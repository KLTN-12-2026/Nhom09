import { Check, ClipboardList, Eye, Search, X } from 'lucide-react';
import { formatCurrency, formatDate, statusLabels } from './adminConstants';
import { Modal, StatusBadge } from './AdminSharedUI';

export const OrderDetailModal = ({
  selectedOrder,
  onClose,
  onUpdateStatus,
  onUpdatePaymentStatus,
}) => {
  if (!selectedOrder) return null;

  return (
    <Modal title={`Chi tiết đơn hàng #${selectedOrder._id?.slice(-8)?.toUpperCase()}`} onClose={onClose}>
      <div className="space-y-6">
        <div className="rounded-xl bg-[#F7F9F6] p-4 border border-[#E8EEE9]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-[#758278]">Trạng thái hiện tại:</span>
            <StatusBadge status={selectedOrder.orderStatus} />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            <div className="min-w-0">
              <span className="text-[10px] text-[#758278]">Mã đơn:</span>
              <p className="font-mono font-bold text-[#17231D] truncate" title={`#${selectedOrder._id?.toUpperCase()}`}>
                #{selectedOrder._id?.toUpperCase()}
              </p>
            </div>
            <div>
              <span className="text-[10px] text-[#758278]">Ngày đặt:</span>
              <p className="font-semibold text-[#17231D]">{formatDate(selectedOrder.createdAt)}</p>
            </div>
            <div>
              <span className="text-[10px] text-[#758278]">Thanh toán:</span>
              <p className="font-semibold text-[#17231D]">
                {selectedOrder.paymentMethod} ({selectedOrder.paymentStatus === 'paid' ? 'Đã trả' : 'Chưa trả'})
              </p>
            </div>
            <div>
              <span className="text-[10px] text-[#758278]">Tổng cộng:</span>
              <p className="font-bold text-sm text-[#16845B]">{formatCurrency(selectedOrder.totalAmount)}</p>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E8EEE9] p-4 bg-white">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#758278] mb-2">Thông tin khách hàng</h4>
            <p className="font-bold text-sm text-[#17231D]">{selectedOrder.user?.name || 'Khách vãng lai'}</p>
            <p className="text-xs text-[#758278] mt-1">SĐT: {selectedOrder.phone || '—'}</p>
            <p className="text-xs text-[#758278]">Email: {selectedOrder.email || '—'}</p>
          </div>
          <div className="rounded-xl border border-[#E8EEE9] p-4 bg-white">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#758278] mb-2">Địa chỉ nhận hàng</h4>
            <p className="text-xs font-semibold text-[#17231D]">{selectedOrder.shippingAddress || 'Nhận tại cửa hàng'}</p>
            <p className="text-xs text-[#758278] mt-2">Ghi chú: {selectedOrder.note || 'Không có ghi chú'}</p>
          </div>
        </div>

        <div className="rounded-xl border border-[#E8EEE9] overflow-hidden">
          <div className="bg-[#F7F9F6] px-4 py-2.5 border-b border-[#E8EEE9] text-xs font-bold text-[#17231D]">
            Danh sách món ăn ({selectedOrder.items?.length || 0})
          </div>
          <div className="divide-y divide-[#E8EEE9]">
            {selectedOrder.items?.map((item) => (
              <div key={`${item.food}-${item.name}`} className="flex items-center justify-between p-3.5">
                <div className="flex items-center gap-3">
                  {item.image && (
                    <img src={item.image} alt={item.name} className="h-11 w-11 rounded-lg object-cover border border-[#E8EEE9]" />
                  )}
                  <div>
                    <p className="font-semibold text-xs text-[#17231D]">{item.name}</p>
                    <p className="text-[11px] text-[#758278]">
                      {formatCurrency(item.price)} × {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-xs text-[#17231D]">
                  {formatCurrency((item.price || 0) * (item.quantity || 1))}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-emerald-50/70 p-4 border border-emerald-200/80">
          <div>
            <span className="text-xs font-bold text-emerald-950 block">
              Phương thức thanh toán: {selectedOrder.paymentMethod} {selectedOrder.paymentMethod === 'BANK' ? '(MB Bank - 0383024159)' : ''}
            </span>
            <p className="text-[11px] text-emerald-800 mt-0.5">
              Trạng thái tiền: <strong>{selectedOrder.paymentStatus === 'paid' ? 'ĐÃ THANH TOÁN' : 'CHỜ THANH TOÁN'}</strong>
            </p>
          </div>
          {selectedOrder.paymentStatus !== 'paid' && selectedOrder.orderStatus !== 'cancelled' ? (
            <button
              type="button"
              onClick={() => onUpdatePaymentStatus(selectedOrder._id, 'paid')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all shrink-0"
            >
              <Check size={15} /> Xác nhận đã nhận tiền {selectedOrder.paymentMethod === 'BANK' ? '(MB Bank)' : ''}
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-white px-3 py-1.5 rounded-lg border border-emerald-200">
              <Check size={14} className="text-emerald-600" /> Đã xác nhận thanh toán
            </span>
          )}
        </div>

        {!['completed', 'cancelled'].includes(selectedOrder.orderStatus) && (
          <div className="flex items-center justify-between rounded-xl bg-amber-50/60 p-4 border border-amber-200/60">
            <span className="text-xs font-semibold text-amber-900">Cập nhật nhanh trạng thái:</span>
            <div className="flex items-center gap-2">
              <select
                value={selectedOrder.orderStatus}
                onChange={(e) => onUpdateStatus(selectedOrder._id, e.target.value)}
                className="h-8 rounded-lg border border-amber-300 bg-white px-2.5 text-xs font-bold text-amber-900 outline-none"
              >
                {Object.entries(statusLabels).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

const OrdersTab = ({
  statusFilter,
  setStatusFilter,
  orderStatusCounts,
  orderSearchTerm,
  setOrderSearchTerm,
  orderPaymentStatusFilter,
  setOrderPaymentStatusFilter,
  orderPaymentMethodFilter,
  setOrderPaymentMethodFilter,
  filteredOrders,
  handleUpdatePaymentStatus,
  handleUpdateStatus,
  setSelectedOrder,
}) => {
  const hasFilters =
    orderSearchTerm ||
    statusFilter !== 'all' ||
    orderPaymentStatusFilter !== 'all' ||
    orderPaymentMethodFilter !== 'all';

  const resetFilters = () => {
    setOrderSearchTerm('');
    setStatusFilter('all');
    setOrderPaymentStatusFilter('all');
    setOrderPaymentMethodFilter('all');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17231D]">Quản lý đơn hàng</h1>
          <p className="text-xs text-[#758278]">Theo dõi tiến độ, trạng thái thanh toán và thông tin giao nhận</p>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        {[
          { key: 'all', label: 'Tất cả đơn' },
          { key: 'pending', label: 'Chờ xác nhận' },
          { key: 'confirmed', label: 'Đã xác nhận' },
          { key: 'preparing', label: 'Đang chuẩn bị' },
          { key: 'shipping', label: 'Đang giao' },
          { key: 'completed', label: 'Hoàn thành' },
          { key: 'cancelled', label: 'Đã hủy' },
        ].map((s) => (
          <button
            key={s.key}
            onClick={() => setStatusFilter(s.key)}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 font-semibold transition-all ${
              statusFilter === s.key
                ? 'bg-[#16845B] text-white shadow-xs'
                : 'bg-white border border-[#E8EEE9] text-[#758278] hover:text-[#17231D] hover:bg-[#F7F9F6]'
            }`}
          >
            <span>{s.label}</span>
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                statusFilter === s.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-[#758278]'
              }`}
            >
              {orderStatusCounts[s.key] || 0}
            </span>
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-[#E8EEE9] bg-white shadow-xs overflow-hidden">
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#E8EEE9]">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#758278]" size={16} />
            <input
              type="text"
              placeholder="Tìm theo mã đơn (#...), tên khách, SĐT, món ăn..."
              value={orderSearchTerm}
              onChange={(e) => setOrderSearchTerm(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] pl-10 pr-9 text-xs font-medium text-[#17231D] outline-none transition focus:border-[#16845B] focus:bg-white"
            />
            {orderSearchTerm && (
              <button
                type="button"
                onClick={() => setOrderSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#758278] hover:text-[#17231D] p-1"
                title="Xóa từ khóa tìm kiếm"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={orderPaymentStatusFilter}
              onChange={(e) => setOrderPaymentStatusFilter(e.target.value)}
              className="h-10 rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3 text-xs font-semibold text-[#17231D] outline-none focus:border-[#16845B]"
            >
              <option value="all">Tất cả thanh toán</option>
              <option value="paid">Đã thanh toán</option>
              <option value="unpaid">Chờ thanh toán</option>
            </select>

            <select
              value={orderPaymentMethodFilter}
              onChange={(e) => setOrderPaymentMethodFilter(e.target.value)}
              className="h-10 rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3 text-xs font-semibold text-[#17231D] outline-none focus:border-[#16845B]"
            >
              <option value="all">Tất cả phương thức</option>
              <option value="BANK">Chuyển khoản (BANK)</option>
              <option value="MOMO">Ví MoMo</option>
              <option value="VNPAY">Cổng VNPAY</option>
              <option value="COD">Tiền mặt (COD)</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="h-10 rounded-xl border border-gray-200 bg-gray-100 hover:bg-gray-200 px-3 text-xs font-semibold text-gray-700 transition-colors"
                title="Đặt lại toàn bộ bộ lọc và tìm kiếm"
              >
                Đặt lại
              </button>
            )}

            <div className="text-xs font-medium text-[#758278] whitespace-nowrap pl-2">
              Hiển thị <span className="font-bold text-[#17231D]">{filteredOrders.length}</span> đơn hàng
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E8EEE9] bg-[#F7F9F6] text-[11px] font-bold uppercase tracking-wider text-[#758278]">
              <tr>
                <th className="px-5 py-3.5">Mã đơn</th>
                <th className="px-5 py-3.5">Khách hàng</th>
                <th className="px-5 py-3.5">Liên hệ</th>
                <th className="px-5 py-3.5">Ngày đặt</th>
                <th className="px-5 py-3.5">Thanh toán</th>
                <th className="px-5 py-3.5 text-right">Tổng tiền</th>
                <th className="px-5 py-3.5">Trạng thái</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EEE9]/60">
              {filteredOrders.length > 0 ? (
                filteredOrders.map((order) => (
                  <tr key={order._id} className="hover:bg-[#F7F9F6]/60 transition-colors">
                    <td className="px-5 py-4 font-mono text-xs font-bold text-[#17231D]">
                      #{order._id?.slice(-8)?.toUpperCase()}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-bold text-xs text-[#17231D]">{order.user?.name || 'Khách'}</p>
                      <p className="text-[11px] text-[#758278] truncate max-w-[160px]">
                        {order.shippingAddress || 'Nhận tại cửa hàng'}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-[#758278]">
                      <p className="font-semibold text-[#17231D]">{order.phone || '—'}</p>
                      <p className="text-[11px] text-[#758278] truncate max-w-[140px]">{order.email}</p>
                    </td>
                    <td className="px-5 py-4 text-xs text-[#758278] whitespace-nowrap">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="flex flex-col gap-1 items-start">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                              order.paymentStatus === 'paid'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {order.paymentStatus === 'paid' ? 'Đã thanh toán' : 'Chờ thanh toán'}
                          </span>
                          <span className="text-[10px] text-gray-500 font-semibold">({order.paymentMethod})</span>
                        </div>
                        {order.paymentStatus !== 'paid' && order.orderStatus !== 'cancelled' && (
                          <button
                            type="button"
                            onClick={() => handleUpdatePaymentStatus(order._id, 'paid')}
                            className="inline-flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-700 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm transition-all"
                            title="Nhân viên kiểm tra tiền vào tài khoản MB Bank và bấm xác nhận"
                          >
                            <Check size={11} /> Xác nhận đã nhận
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right font-bold text-xs text-[#17231D] whitespace-nowrap">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      {['completed', 'cancelled'].includes(order.orderStatus) ? (
                        <StatusBadge status={order.orderStatus} />
                      ) : (
                        <select
                          value={order.orderStatus}
                          onChange={(e) => handleUpdateStatus(order._id, e.target.value)}
                          className="h-8 rounded-lg border border-[#E8EEE9] bg-white px-2.5 text-xs font-semibold text-[#17231D] outline-none hover:border-[#16845B] focus:border-[#16845B]"
                        >
                          {Object.entries(statusLabels).map(([val, label]) => (
                            <option key={val} value={val}>
                              {label}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E8EEE9] px-3 text-xs font-semibold text-[#17231D] hover:bg-[#E8F5EE] hover:text-[#116344] transition-colors"
                      >
                        <Eye size={13} /> Chi tiết
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="p-12 text-center">
                    <ClipboardList className="mx-auto mb-3 text-[#758278]/40" size={32} />
                    <p className="font-bold text-sm text-[#17231D]">Không tìm thấy đơn hàng nào</p>
                    <p className="mt-1 text-xs text-[#758278]">Thử đổi từ khóa tìm kiếm hoặc bỏ chọn bộ lọc trạng thái.</p>
                    {hasFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="mt-3.5 inline-flex items-center gap-1.5 rounded-xl bg-[#16845B] hover:bg-[#116344] px-4 py-2 text-xs font-bold text-white shadow-sm transition-all"
                      >
                        Đặt lại tất cả bộ lọc &amp; tìm kiếm
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default OrdersTab;
