import { Link } from 'react-router-dom';
import { QrCode, ReceiptText, RotateCcw, ShoppingCart } from 'lucide-react';
import {
  formatCurrency,
  formatDateTime,
  orderSteps,
  statusClasses,
  statusLabels,
} from './profileConstants';

const FALLBACK_FOOD_IMAGE =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=800&auto=format&fit=crop';

const StatusBadge = ({ status }) => (
  <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${statusClasses[status] || 'border-gray-200 bg-gray-50 text-gray-600'}`}>
    {statusLabels[status] || status}
  </span>
);

const OrderMeta = ({ label, value }) => (
  <div className="flex items-center justify-between md:block">
    <p className="text-gray-500">{label}</p>
    <p className="font-bold text-dark">{value}</p>
  </div>
);

const OrderCard = ({ order, onCancelOrder, onReorder, onViewBankQr }) => {
  const currentStepIndex = Math.max(0, orderSteps.findIndex((step) => step.key === order.orderStatus));
  const isCancelled = order.orderStatus === 'cancelled';
  const isCompleted = order.orderStatus === 'completed';
  const isHistory = isCompleted || isCancelled;

  return (
    <div className={`rounded-2xl border p-5 shadow-sm transition-all ${isCancelled ? 'border-rose-100 bg-rose-50/70' : 'border-gray-100 bg-white'}`}>
      <div className="flex flex-col justify-between gap-4 border-b pb-4 md:flex-row md:items-start">
        <div>
          <p className="text-sm text-gray-500">
            Mã đơn: <span className="font-mono font-bold text-dark">#{order._id.slice(-8).toUpperCase()}</span>
          </p>
          <p className="mt-1 text-sm text-gray-500">Ngày đặt: {formatDateTime(order.createdAt)}</p>
          <p className="mt-1 text-sm text-gray-500">Giao tới: {order.shippingAddress}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          <StatusBadge status={order.orderStatus} />

          {order.paymentMethod === 'BANK' && order.paymentStatus === 'unpaid' && !isCancelled && (
            <button
              type="button"
              onClick={() => onViewBankQr && onViewBankQr(order)}
              className="flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 shadow-sm hover:bg-emerald-100 hover:border-emerald-400 transition-all active:scale-95"
              title="Mở mã QR VietQR MB Bank có sẵn số tiền đơn hàng để quét thanh toán"
            >
              <QrCode size={13} className="text-emerald-700" />
              Mã QR thanh toán
            </button>
          )}
          {order.orderStatus === 'pending' && (
            order.paymentStatus === 'paid' ? (
              <span className="rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-700" title="Đơn đã thanh toán online. Vui lòng liên hệ hotline để hỗ trợ hủy & hoàn tiền.">
                Đã thanh toán (Liên hệ hủy)
              </span>
            ) : (
              <button onClick={() => onCancelOrder(order._id)} className="rounded-full border border-red-200 px-3 py-1 text-xs font-bold text-red-600 hover:bg-red-50">
                Hủy đơn
              </button>
            )
          )}

          {isHistory && onReorder && (
            <button
              onClick={() => onReorder(order.items)}
              title="Thêm tất cả món vào giỏ hàng và chuyển sang trang giỏ"
              className="flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary-light/40 px-3 py-1 text-xs font-bold text-primary transition-all hover:bg-primary hover:text-white hover:shadow-md active:scale-95"
            >
              <RotateCcw size={12} />
              Mua lại
            </button>
          )}
        </div>
      </div>

      {!isCancelled && order.orderStatus !== 'completed' && (
        <div className="my-5 grid gap-3 md:grid-cols-5">
          {orderSteps.map((step, index) => {
            const Icon = step.icon;
            const done = index <= currentStepIndex;
            return (
              <div key={step.key} className={`rounded-2xl border p-3 text-center ${done ? 'border-primary/30 bg-primary-light/50 text-primary' : 'border-gray-100 bg-gray-50 text-gray-400'}`}>
                <Icon className="mx-auto mb-2" size={18} />
                <p className="text-xs font-bold">{step.label}</p>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 space-y-3">
        {order.items.map((item, index) => (
          <div key={`${order._id}-${index}`} className="flex items-center justify-between gap-4 text-sm">
            <div className="flex min-w-0 items-center gap-3">
              <img
                src={item.image || FALLBACK_FOOD_IMAGE}
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = FALLBACK_FOOD_IMAGE;
                }}
                alt={item.name}
                className="h-12 w-12 rounded-xl object-cover"
              />
              <div className="min-w-0">
                <p className="truncate font-bold">{item.name}</p>
                <p className="text-gray-500">Số lượng: {item.quantity}</p>
              </div>
            </div>
            <span className="shrink-0 font-bold text-gray-700">{formatCurrency(item.price * item.quantity)}</span>
          </div>
        ))}
      </div>

      <div className={`mt-5 rounded-2xl p-4 text-sm ${isCancelled ? 'bg-rose-100/70' : 'bg-gray-50'}`}>
        <div className="grid gap-3 md:grid-cols-3">
          <OrderMeta label="Thanh toán" value={order.paymentMethod} />
          <OrderMeta label="Trạng thái phí" value={order.paymentStatus === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'} />
          <div className="flex items-center justify-between md:block md:text-right">
            <p className="text-gray-500">Tổng tiền</p>
            <p className="text-xl font-extrabold text-primary">{formatCurrency(order.totalAmount)}</p>
          </div>
        </div>

        {isCompleted && onReorder && (
          <button
            onClick={() => onReorder(order.items)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-primary/30 bg-white py-2.5 text-sm font-bold text-primary transition-all hover:bg-primary hover:text-white hover:shadow-lg active:scale-[0.98]"
          >
            <ShoppingCart size={16} />
            Đặt lại đơn hàng này
          </button>
        )}
      </div>
    </div>
  );
};

export const OrdersSection = ({ title, loading, orders, emptyTitle, emptyDescription, onCancelOrder, onReorder, onViewBankQr }) => (
  <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-3d">
    {title && <h3 className="mb-5 text-2xl font-bold text-dark">{title}</h3>}
    {loading ? (
      <div className="py-16 text-center text-gray-500">Đang tải đơn hàng...</div>
    ) : orders.length === 0 ? (
      <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-6 py-12 text-center">
        <ReceiptText className="mx-auto mb-3 text-gray-400" size={34} />
        <p className="font-bold text-dark">{emptyTitle}</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">{emptyDescription}</p>
        <Link to="/foods" className="mt-5 inline-flex rounded-xl bg-primary px-5 py-2 font-bold text-white hover:bg-primary-dark transition-colors shadow-md shadow-primary-light">
          Xem thực đơn
        </Link>
      </div>
    ) : (
      <div className="space-y-5">
        {orders.map((order) => (
          <OrderCard
            key={order._id}
            order={order}
            onCancelOrder={onCancelOrder}
            onReorder={onReorder}
            onViewBankQr={onViewBankQr}
          />
        ))}
      </div>
    )}
  </section>
);
