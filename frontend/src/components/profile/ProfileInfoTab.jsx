import { User } from 'lucide-react';

export const ProfileInput = ({ label, value, onChange, required = false, type = 'text' }) => (
  <label className="block">
    <span className="mb-1 block text-sm font-semibold text-gray-700">
      {label} {required && <span className="text-red-500">*</span>}
    </span>
    <input
      type={type}
      required={required}
      className="w-full rounded-xl border px-4 py-2 outline-none focus:border-primary focus:ring-1 focus:ring-primary"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  </label>
);

const ProfileInfoTab = ({
  userEmail,
  infoData,
  setInfoData,
  onSubmitInfo,
  passwordForm,
  setPasswordForm,
  onSubmitPassword,
}) => (
  <>
    <section className="rounded-3xl border border-gray-100 bg-white p-8 shadow-3d">
      <div className="mb-6 flex items-center justify-between border-b pb-4">
        <h3 className="flex items-center gap-2 text-2xl font-bold text-dark">
          <User className="text-primary" />
          Thông tin cá nhân
        </h3>
      </div>
      <form onSubmit={onSubmitInfo} className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <ProfileInput label="Họ và tên" value={infoData.name} onChange={(value) => setInfoData({ ...infoData, name: value })} required />
          <ProfileInput label="Số điện thoại" value={infoData.phone} onChange={(value) => setInfoData({ ...infoData, phone: value })} />
          <div className="md:col-span-2">
            <ProfileInput label="Địa chỉ" value={infoData.address} onChange={(value) => setInfoData({ ...infoData, address: value })} />
          </div>
          <div className="md:col-span-2">
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-gray-700">Email (Không thể thay đổi)</span>
              <input
                type="email"
                value={userEmail || ''}
                disabled
                className="w-full rounded-xl border bg-gray-50 px-4 py-2 text-gray-500 outline-none cursor-not-allowed"
              />
            </label>
          </div>
        </div>
        <button type="submit" className="rounded-xl bg-primary px-6 py-2 font-bold text-white transition-colors hover:bg-primary-dark shadow-md shadow-primary-light">
          Lưu thông tin
        </button>
      </form>
    </section>

    <section className="rounded-3xl border border-gray-100 bg-white p-8 shadow-3d">
      <h3 className="mb-6 border-b pb-4 text-2xl font-bold text-dark">Thay đổi mật khẩu</h3>
      <form onSubmit={onSubmitPassword} className="grid gap-4 md:grid-cols-3">
        <ProfileInput
          label="Mật khẩu hiện tại"
          type="password"
          value={passwordForm.currentPassword}
          onChange={(value) => setPasswordForm({ ...passwordForm, currentPassword: value })}
          required
        />
        <ProfileInput
          label="Mật khẩu mới"
          type="password"
          value={passwordForm.newPassword}
          onChange={(value) => setPasswordForm({ ...passwordForm, newPassword: value })}
          required
        />
        <ProfileInput
          label="Xác nhận mật khẩu"
          type="password"
          value={passwordForm.confirmPassword}
          onChange={(value) => setPasswordForm({ ...passwordForm, confirmPassword: value })}
          required
        />
        <div className="md:col-span-3">
          <button type="submit" className="rounded-xl bg-dark px-6 py-2 font-bold text-white transition-colors hover:bg-slate-700">
            Cập nhật mật khẩu
          </button>
        </div>
      </form>
    </section>
  </>
);

export default ProfileInfoTab;
