import { AlertCircle, Award, Check, Edit3, Search, Users, X } from 'lucide-react';
import { formatCurrency, formatDate } from './adminConstants';
import { Modal } from './AdminSharedUI';

export const UserEditModal = ({
  editingUser,
  closeUserForm,
  handleUpdateUserInfo,
  userForm,
  setUserForm,
  userFormError,
  saving,
}) => {
  if (!editingUser) return null;

  return (
    <Modal title={`Chỉnh sửa thông tin: ${editingUser.name}`} onClose={closeUserForm}>
      <div className="mb-4 grid gap-2.5 sm:grid-cols-2 rounded-xl bg-[#F7F9F6] p-3 text-xs border border-[#E8EEE9]">
        <div>
          <span className="text-[10px] text-[#758278]">Email tài khoản:</span>
          <p className="font-semibold text-[#17231D]">{editingUser.email}</p>
        </div>
        <div>
          <span className="text-[10px] text-[#758278]">Hạng thành viên:</span>
          <p className="font-semibold text-[#16845B]">{editingUser.tier || 'Thành viên'}</p>
        </div>
        <div>
          <span className="text-[10px] text-[#758278]">Tổng chi tiêu:</span>
          <p className="font-bold text-[#17231D]">{formatCurrency(editingUser.totalSpent || 0)}</p>
        </div>
        <div>
          <span className="text-[10px] text-[#758278]">Ngày đăng ký:</span>
          <p className="font-semibold text-[#17231D]">{formatDate(editingUser.createdAt)}</p>
        </div>
      </div>

      <form onSubmit={handleUpdateUserInfo} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#17231D] mb-1.5">Họ và tên *</label>
          <input
            value={userForm.name}
            onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
            required
            className="h-10 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3.5 text-xs text-[#17231D] outline-none focus:border-[#16845B] focus:bg-white"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-[#17231D] mb-1.5">Số điện thoại</label>
            <input
              value={userForm.phone}
              onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
              placeholder="0987654321"
              className="h-10 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3.5 text-xs text-[#17231D] outline-none focus:border-[#16845B] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#17231D] mb-1.5">Địa chỉ giao hàng</label>
            <input
              value={userForm.address}
              onChange={(e) => setUserForm({ ...userForm, address: e.target.value })}
              placeholder="Số nhà, đường, phường..."
              className="h-10 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3.5 text-xs text-[#17231D] outline-none focus:border-[#16845B] focus:bg-white"
            />
          </div>
        </div>

        {userFormError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 flex items-center gap-2">
            <AlertCircle size={15} /> {userFormError}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={closeUserForm}
            className="rounded-xl border border-[#E8EEE9] px-4 py-2 text-xs font-semibold text-[#758278] hover:bg-slate-50 transition-colors"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#16845B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#116344] transition-colors disabled:opacity-60 shadow-xs"
          >
            {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const UsersTab = ({
  customerNameFilter,
  setCustomerNameFilter,
  filteredUsers,
  openUserForm,
  handleToggleUserBlock,
}) => (
  <div className="space-y-5">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#17231D]">Quản lý khách hàng</h1>
        <p className="text-xs text-[#758278]">Hồ sơ thành viên, tổng chi tiêu và trạng thái tài khoản</p>
      </div>
    </div>

    <div className="rounded-2xl border border-[#E8EEE9] bg-white shadow-xs overflow-hidden">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#E8EEE9]">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#758278]" size={16} />
          <input
            value={customerNameFilter}
            onChange={(e) => setCustomerNameFilter(e.target.value)}
            placeholder="Tìm theo tên khách, email, số điện thoại..."
            className="h-10 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] pl-10 pr-4 text-xs font-medium text-[#17231D] outline-none transition focus:border-[#16845B] focus:bg-white"
          />
        </div>
        <div className="text-xs font-medium text-[#758278]">
          Hiển thị <span className="font-bold text-[#17231D]">{filteredUsers.length}</span> người dùng
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E8EEE9] bg-[#F7F9F6] text-[11px] font-bold uppercase tracking-wider text-[#758278]">
            <tr>
              <th className="px-5 py-3.5">Khách hàng</th>
              <th className="px-5 py-3.5">Liên hệ</th>
              <th className="px-5 py-3.5">Hạng thành viên</th>
              <th className="px-5 py-3.5 text-right">Tổng chi tiêu</th>
              <th className="px-5 py-3.5">Ngày tham gia</th>
              <th className="px-5 py-3.5 text-center">Trạng thái</th>
              <th className="px-5 py-3.5 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EEE9]/60">
            {filteredUsers.length > 0 ? (
              filteredUsers.map((item) => (
                <tr key={item._id} className="hover:bg-[#F7F9F6]/60 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F5EE] text-xs font-bold text-[#16845B]">
                        {item.name?.charAt(0)?.toUpperCase() || 'U'}
                      </div>
                      <div>
                        <p className="font-bold text-xs text-[#17231D]">{item.name}</p>
                        <p className="text-[11px] text-[#758278]">{item.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-xs text-[#758278]">
                    <p className="font-medium text-[#17231D]">{item.email}</p>
                    <p className="text-[11px]">{item.phone || 'Chưa cập nhật SĐT'}</p>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                        item.tier === 'Kim Cương'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : item.tier === 'Vàng'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      <Award size={12} /> {item.tier || 'Thành viên'}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right font-bold text-xs text-[#17231D]">
                    {formatCurrency(item.totalSpent || 0)}
                  </td>
                  <td className="px-5 py-4 text-xs text-[#758278] whitespace-nowrap">
                    {formatDate(item.createdAt)}
                  </td>
                  <td className="px-5 py-4 text-center whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                        item.isBlocked
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {item.isBlocked ? <X size={12} /> : <Check size={12} />}
                      {item.isBlocked ? 'Đã khóa' : 'Hoạt động'}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => openUserForm(item)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8EEE9] px-2.5 text-xs font-semibold text-[#17231D] hover:bg-[#E8F5EE] hover:text-[#116344] transition-colors"
                      >
                        <Edit3 size={13} /> Sửa
                      </button>
                      <button
                        onClick={() => handleToggleUserBlock(item)}
                        className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                          item.isBlocked
                            ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            : 'border-rose-200 text-rose-700 hover:bg-rose-50'
                        }`}
                      >
                        {item.isBlocked ? 'Mở khóa' : 'Khóa'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" className="p-12 text-center">
                  <Users className="mx-auto mb-3 text-[#758278]/40" size={32} />
                  <p className="font-bold text-sm text-[#17231D]">Không tìm thấy khách hàng nào</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);

export default UsersTab;
