import { ClipboardList, DollarSign, Eye, TrendingUp } from 'lucide-react';
import { formatCurrency, formatDate } from './adminConstants';

const RevenueTab = ({
  revenueFilterType,
  setRevenueFilterType,
  revenueFilterDate,
  setRevenueFilterDate,
  revenueFilterMonth,
  setRevenueFilterMonth,
  revenueFilterYear,
  setRevenueFilterYear,
  revenueStats,
  periodPaidOrders,
  setSelectedOrder,
}) => {
  const totalRevenueFiltered = revenueStats.reduce((s, r) => s + r.revenue, 0);
  const totalOrdersFiltered = revenueStats.reduce((s, r) => s + r.orders, 0);
  const averageOrderFiltered = totalOrdersFiltered ? formatCurrency(Math.round(totalRevenueFiltered / totalOrdersFiltered)) : '—';
  const currentYear = new Date().getFullYear();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17231D]">Báo cáo doanh thu</h1>
          <p className="text-xs text-[#758278]">
            Tổng hợp số liệu kinh doanh minh bạch theo ngày, tháng, năm (Không sử dụng biểu đồ)
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[#E8EEE9] bg-white p-1 text-xs font-semibold shadow-2xs">
          <select
            value={revenueFilterType}
            onChange={(e) => setRevenueFilterType(e.target.value)}
            className="rounded-lg bg-[#F7F9F6] px-3 py-1.5 text-xs font-bold text-[#17231D] outline-none"
          >
            <option value="day">Theo ngày</option>
            <option value="month">Theo tháng</option>
            <option value="year">Theo năm</option>
          </select>

          {revenueFilterType === 'day' && (
            <input
              type="date"
              value={revenueFilterDate}
              onChange={(e) => setRevenueFilterDate(e.target.value)}
              className="rounded-lg bg-[#E8F5EE] px-3 py-1 text-xs font-bold text-[#116344] outline-none"
            />
          )}

          {revenueFilterType === 'month' && (
            <div className="flex items-center gap-1 rounded-lg bg-[#E8F5EE] px-2.5 py-1 text-xs font-bold text-[#116344]">
              <select
                value={parseInt(revenueFilterMonth.split('-')[1] || '1', 10)}
                onChange={(e) => {
                  const year = revenueFilterMonth.split('-')[0] || currentYear;
                  const month = String(e.target.value).padStart(2, '0');
                  setRevenueFilterMonth(`${year}-${month}`);
                }}
                className="bg-transparent outline-none cursor-pointer font-bold text-[#116344]"
              >
                {Array.from({ length: 12 }).map((_, i) => (
                  <option key={i + 1} value={i + 1} className="text-[#17231D]">
                    Tháng {i + 1}
                  </option>
                ))}
              </select>
              <span>/</span>
              <select
                value={revenueFilterMonth.split('-')[0]}
                onChange={(e) => {
                  const month = revenueFilterMonth.split('-')[1] || '01';
                  setRevenueFilterMonth(`${e.target.value}-${month}`);
                }}
                className="bg-transparent outline-none cursor-pointer font-bold text-[#116344]"
              >
                {Array.from({ length: 5 }).map((_, i) => {
                  const y = currentYear - i;
                  return (
                    <option key={y} value={y.toString()} className="text-[#17231D]">
                      {y}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {revenueFilterType === 'year' && (
            <select
              value={revenueFilterYear}
              onChange={(e) => setRevenueFilterYear(e.target.value)}
              className="rounded-lg bg-[#E8F5EE] px-3 py-1 text-xs font-bold text-[#116344] outline-none"
            >
              {Array.from({ length: 5 }).map((_, i) => {
                const y = currentYear - i;
                return (
                  <option key={y} value={y.toString()} className="text-[#17231D]">
                    Năm {y}
                  </option>
                );
              })}
            </select>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E8EEE9] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#758278]">Doanh thu kỳ lọc</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F5EE] text-[#16845B]">
              <DollarSign size={18} />
            </div>
          </div>
          <p className="text-2xl font-bold tracking-tight text-[#17231D]">{formatCurrency(totalRevenueFiltered)}</p>
          <p className="mt-1 text-xs text-[#758278]">
            {revenueFilterType === 'day'
              ? `Ngày ${new Date(revenueFilterDate).toLocaleDateString('vi-VN')}`
              : revenueFilterType === 'month'
              ? `Tháng ${parseInt(revenueFilterMonth.split('-')[1] || '1', 10)}/${revenueFilterMonth.split('-')[0]}`
              : `Năm ${revenueFilterYear}`}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E8EEE9] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#758278]">Đơn hoàn thành</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF4DF] text-amber-700">
              <ClipboardList size={18} />
            </div>
          </div>
          <p className="text-2xl font-bold tracking-tight text-[#17231D]">
            {totalOrdersFiltered.toLocaleString('vi-VN')} đơn
          </p>
          <p className="mt-1 text-xs text-[#758278]">Đã thanh toán thành công</p>
        </div>

        <div className="rounded-2xl border border-[#E8EEE9] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#758278]">Giá trị trung bình</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <TrendingUp size={18} />
            </div>
          </div>
          <p className="text-2xl font-bold tracking-tight text-[#17231D]">{averageOrderFiltered}</p>
          <p className="mt-1 text-xs text-[#758278]">Trung bình mỗi đơn hàng</p>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E8EEE9] bg-white shadow-xs overflow-hidden">
        <div className="border-b border-[#E8EEE9] px-6 py-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-bold text-base text-[#17231D]">Bảng phân rã chi tiết doanh thu</h3>
            <p className="text-xs text-[#758278]">Gom nhóm theo ngày/tháng kèm danh sách mã đơn hàng</p>
          </div>
          <span className="text-xs text-[#758278]">
            Tổng cộng <span className="font-bold text-[#16845B]">{totalOrdersFiltered}</span> đơn đã thanh toán
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E8EEE9] bg-[#F7F9F6] text-[11px] font-bold uppercase tracking-wider text-[#758278]">
              <tr>
                <th className="px-6 py-3.5">Mốc thời gian</th>
                <th className="px-6 py-3.5 text-center">Số đơn</th>
                <th className="px-6 py-3.5">Mã đơn hàng liên quan</th>
                <th className="px-6 py-3.5 text-right">Doanh thu ghi nhận</th>
                <th className="px-6 py-3.5 text-right">Tỷ trọng (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EEE9]/60">
              {revenueStats.length > 0 ? (
                revenueStats.map((item) => (
                  <tr key={item.sortKey} className="hover:bg-[#F7F9F6]/60 transition-colors">
                    <td className="px-6 py-4 font-semibold text-xs text-[#17231D] whitespace-nowrap">{item.label}</td>
                    <td className="px-6 py-4 text-center font-bold text-xs text-[#17231D]">{item.orders}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap items-center gap-1.5 max-w-[340px]">
                        {item.orderList?.map((o) => (
                          <button
                            key={o._id}
                            onClick={() => setSelectedOrder(o)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E8EEE9] bg-[#F7F9F6] px-2 py-0.5 font-mono text-[11px] font-bold text-[#16845B] hover:bg-[#E8F5EE] hover:border-[#16845B]/40 transition-colors shadow-2xs cursor-pointer"
                            title={`Xem chi tiết đơn #${o._id?.toUpperCase()} - ${o.user?.name || 'Khách'} (${formatCurrency(o.totalAmount)})`}
                          >
                            #{o._id?.slice(-6)?.toUpperCase()}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-xs text-[#16845B] whitespace-nowrap">
                      {formatCurrency(item.revenue)}
                    </td>
                    <td className="px-6 py-4 text-right text-xs text-[#758278] font-mono whitespace-nowrap">
                      {((item.revenue / (totalRevenueFiltered || 1)) * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="p-10 text-center text-xs text-[#758278]">
                    Chưa có dữ liệu thanh toán trong kỳ lọc này.
                  </td>
                </tr>
              )}
            </tbody>
            {revenueStats.length > 0 && (
              <tfoot className="border-t-2 border-[#E8EEE9] bg-[#F7F9F6] font-bold text-xs text-[#17231D]">
                <tr>
                  <td className="px-6 py-4">TỔNG CỘNG KỲ LỌC</td>
                  <td className="px-6 py-4 text-center">{totalOrdersFiltered} đơn</td>
                  <td className="px-6 py-4 text-xs text-[#758278] font-normal">
                    (Bấm vào từng mã đơn để xem chi tiết)
                  </td>
                  <td className="px-6 py-4 text-right text-[#16845B] text-sm whitespace-nowrap">
                    {formatCurrency(totalRevenueFiltered)}
                  </td>
                  <td className="px-6 py-4 text-right font-mono whitespace-nowrap">100.0%</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E8EEE9] bg-white shadow-xs overflow-hidden">
        <div className="border-b border-[#E8EEE9] px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base text-[#17231D]">Danh sách giao dịch chi tiết trong kỳ</h3>
            <p className="text-xs text-[#758278]">
              Chi tiết từng đơn đã thanh toán kèm mã vận đơn, tên khách hàng và tổng tiền
            </p>
          </div>
          <span className="rounded-lg bg-[#E8F5EE] px-2.5 py-1 text-xs font-bold text-[#16845B]">
            {periodPaidOrders.length} đơn hàng
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E8EEE9] bg-[#F7F9F6] text-[11px] font-bold uppercase tracking-wider text-[#758278]">
              <tr>
                <th className="px-6 py-3.5">Mã đơn</th>
                <th className="px-6 py-3.5">Khách hàng</th>
                <th className="px-6 py-3.5">Thời gian đặt</th>
                <th className="px-6 py-3.5">Phương thức</th>
                <th className="px-6 py-3.5 text-right">Tổng thanh toán</th>
                <th className="px-6 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EEE9]/60">
              {periodPaidOrders.length > 0 ? (
                periodPaidOrders.map((order) => (
                  <tr key={order._id} className="hover:bg-[#F7F9F6]/60 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs font-bold text-[#16845B] whitespace-nowrap">
                      #{order._id?.slice(-8)?.toUpperCase()}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-xs text-[#17231D]">{order.user?.name || 'Khách'}</p>
                      <p className="text-[11px] text-[#758278]">{order.phone || '—'}</p>
                    </td>
                    <td className="px-6 py-4 text-xs text-[#758278] whitespace-nowrap">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-[#17231D] whitespace-nowrap">
                      <span className="rounded-md border border-[#E8EEE9] bg-[#F7F9F6] px-2.5 py-1 text-[11px] font-semibold">
                        {order.paymentMethod || 'Tiền mặt'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-xs text-[#17231D] whitespace-nowrap">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8EEE9] px-2.5 text-xs font-semibold text-[#17231D] hover:bg-[#E8F5EE] hover:text-[#116344] transition-colors"
                      >
                        <Eye size={13} /> Chi tiết
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-xs text-[#758278]">
                    Chưa có đơn hàng nào trong kỳ lọc này.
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

export default RevenueTab;
