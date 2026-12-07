import { Bell, Check, Trash2 } from 'lucide-react';
import { formatDate } from './adminConstants';

const NotificationsTab = ({
  notifications,
  unreadNotifications,
  notificationFilter,
  setNotificationFilter,
  handleMarkAllNotificationsAsRead,
  handleClearAllNotifications,
  handleOpenNotification,
  handleDeleteNotification,
  getNotificationFoodId,
}) => (
  <div className="space-y-5">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#17231D]">Trung tâm thông báo</h1>
        <p className="text-xs text-[#758278]">Cảnh báo tồn kho, đánh giá người dùng và đơn hàng mới</p>
      </div>
      <div className="flex items-center gap-2">
        {unreadNotifications > 0 && (
          <button
            onClick={handleMarkAllNotificationsAsRead}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E8EEE9] bg-white px-3.5 text-xs font-semibold text-[#16845B] hover:bg-[#E8F5EE] transition-colors shadow-2xs"
          >
            <Check size={14} /> Đánh dấu tất cả đã đọc
          </button>
        )}
        {notifications.length > 0 && (
          <button
            onClick={handleClearAllNotifications}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/60 px-3.5 text-xs font-semibold text-rose-600 hover:bg-rose-100/80 transition-colors shadow-2xs"
          >
            <Trash2 size={14} /> Xóa tất cả
          </button>
        )}
      </div>
    </div>

    <div className="rounded-2xl border border-[#E8EEE9] bg-white shadow-xs overflow-hidden">
      <div className="flex items-center gap-2 border-b border-[#E8EEE9] px-6 py-3 bg-[#F7F9F6] text-xs">
        <button
          onClick={() => setNotificationFilter('all')}
          className={`rounded-lg px-3 py-1 font-semibold transition ${
            notificationFilter === 'all' ? 'bg-white text-[#16845B] shadow-2xs' : 'text-[#758278]'
          }`}
        >
          Tất cả ({notifications.length})
        </button>
        <button
          onClick={() => setNotificationFilter('unread')}
          className={`rounded-lg px-3 py-1 font-semibold transition ${
            notificationFilter === 'unread' ? 'bg-white text-[#16845B] shadow-2xs' : 'text-[#758278]'
          }`}
        >
          Chưa đọc ({unreadNotifications})
        </button>
      </div>

      <div className="divide-y divide-[#E8EEE9]/60">
        {notifications
          .filter((n) => (notificationFilter === 'unread' ? !n.isRead : true))
          .map((notif) => (
            <div
              key={notif._id}
              onClick={() => handleOpenNotification(notif)}
              className={`flex items-start gap-4 p-5 transition-colors cursor-pointer ${
                !notif.isRead ? 'bg-[#E8F5EE]/40 hover:bg-[#E8F5EE]/70' : 'hover:bg-[#F7F9F6]'
              }`}
            >
              <div
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  !notif.isRead ? 'bg-[#16845B] text-white shadow-xs' : 'bg-slate-100 text-[#758278]'
                }`}
              >
                <Bell size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-xs ${!notif.isRead ? 'font-bold text-[#17231D]' : 'font-medium text-[#758278]'}`}>
                    {notif.message}
                  </p>
                  <span className="shrink-0 text-[11px] text-[#758278]">{formatDate(notif.createdAt)}</span>
                </div>
                {getNotificationFoodId(notif) && (
                  <p className="mt-1 text-[11px] font-semibold text-[#16845B] hover:underline">
                    Xem món ăn liên quan →
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={(e) => handleDeleteNotification(notif._id, e)}
                  title="Xóa thông báo này"
                  className="p-1.5 rounded-lg text-[#758278] hover:text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <Trash2 size={15} />
                </button>
                {!notif.isRead && (
                  <span className="h-2 w-2 rounded-full bg-[#16845B] shrink-0" />
                )}
              </div>
            </div>
          ))}
        {notifications.length === 0 && (
          <div className="p-12 text-center">
            <Bell className="mx-auto mb-3 text-[#758278]/40" size={32} />
            <p className="font-bold text-sm text-[#17231D]">Chưa có thông báo nào</p>
          </div>
        )}
      </div>
    </div>
  </div>
);

export default NotificationsTab;
