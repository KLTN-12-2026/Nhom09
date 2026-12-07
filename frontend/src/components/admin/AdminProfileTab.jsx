import { Camera, RefreshCw, ShieldCheck } from 'lucide-react';

const AdminProfileTab = ({
  user,
  avatarInputRef,
  avatarUploading,
  handleAdminAvatarChange,
  adminProfileForm,
  setAdminProfileForm,
  handleAdminProfileUpdate,
  adminPasswordForm,
  setAdminPasswordForm,
  handleAdminPasswordChange,
}) => (
  <div className="space-y-6">
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-[#17231D]">Hồ sơ quản trị viên</h1>
      <p className="text-xs text-[#758278]">Quản lý thông tin định danh và bảo mật tài khoản quản trị</p>
    </div>

    <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
      <div className="rounded-2xl border border-[#E8EEE9] bg-white p-6 shadow-xs text-center flex flex-col items-center">
        <div className="relative mb-4 h-28 w-28 overflow-hidden rounded-2xl border-2 border-[#16845B]/30 bg-slate-100 shadow-sm">
          <img
            src={user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop'}
            alt={user?.name || 'Admin'}
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={() => avatarInputRef.current?.click()}
            className="absolute inset-0 flex items-center justify-center bg-black/40 text-white opacity-0 transition-opacity hover:opacity-100"
          >
            {avatarUploading ? <RefreshCw className="animate-spin" size={22} /> : <Camera size={22} />}
          </button>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={handleAdminAvatarChange}
            className="hidden"
          />
        </div>

        <h3 className="font-bold text-base text-[#17231D]">{user?.name}</h3>
        <p className="text-xs text-[#758278]">{user?.email}</p>
        <span className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-[#E8F5EE] px-3 py-0.5 text-[11px] font-bold text-[#16845B]">
          <ShieldCheck size={13} /> Quản trị viên cấp cao
        </span>

        <button
          type="button"
          onClick={() => avatarInputRef.current?.click()}
          className="mt-5 w-full rounded-xl border border-[#E8EEE9] py-2 text-xs font-semibold text-[#17231D] hover:bg-[#F7F9F6] transition-colors"
        >
          Đổi ảnh đại diện
        </button>
      </div>

      <div className="space-y-6">
        <div className="rounded-2xl border border-[#E8EEE9] bg-white p-6 shadow-xs">
          <h3 className="font-bold text-base text-[#17231D] mb-4">Thông tin cơ bản</h3>
          <form onSubmit={handleAdminProfileUpdate} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#17231D] mb-1.5">Tên hiển thị</label>
              <input
                value={adminProfileForm.name}
                onChange={(e) => setAdminProfileForm({ ...adminProfileForm, name: e.target.value })}
                required
                className="h-10 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3.5 text-xs font-medium text-[#17231D] outline-none transition focus:border-[#16845B] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#17231D] mb-1.5">Địa chỉ Email</label>
              <input
                value={user?.email || ''}
                disabled
                className="h-10 w-full rounded-xl border border-[#E8EEE9] bg-slate-100 px-3.5 text-xs text-[#758278] cursor-not-allowed"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-xl bg-[#16845B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#116344] transition-colors shadow-xs"
              >
                Lưu thay đổi
              </button>
            </div>
          </form>
        </div>

        <div className="rounded-2xl border border-[#E8EEE9] bg-white p-6 shadow-xs">
          <h3 className="font-bold text-base text-[#17231D] mb-4">Đổi mật khẩu</h3>
          <form onSubmit={handleAdminPasswordChange} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold text-[#17231D] mb-1.5">Mật khẩu hiện tại</label>
                <input
                  type="password"
                  value={adminPasswordForm.currentPassword}
                  onChange={(e) =>
                    setAdminPasswordForm({ ...adminPasswordForm, currentPassword: e.target.value })
                  }
                  required
                  className="h-10 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3.5 text-xs font-medium text-[#17231D] outline-none transition focus:border-[#16845B] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#17231D] mb-1.5">Mật khẩu mới</label>
                <input
                  type="password"
                  value={adminPasswordForm.newPassword}
                  onChange={(e) =>
                    setAdminPasswordForm({ ...adminPasswordForm, newPassword: e.target.value })
                  }
                  required
                  className="h-10 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3.5 text-xs font-medium text-[#17231D] outline-none transition focus:border-[#16845B] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#17231D] mb-1.5">Xác nhận mật khẩu</label>
                <input
                  type="password"
                  value={adminPasswordForm.confirmPassword}
                  onChange={(e) =>
                    setAdminPasswordForm({ ...adminPasswordForm, confirmPassword: e.target.value })
                  }
                  required
                  className="h-10 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3.5 text-xs font-medium text-[#17231D] outline-none transition focus:border-[#16845B] focus:bg-white"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-4 py-2 text-xs font-semibold text-[#17231D] hover:bg-[#16845B] hover:text-white transition-colors"
              >
                Cập nhật mật khẩu
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
);

export default AdminProfileTab;
