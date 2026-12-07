import { Activity, Edit3, Save, ShieldAlert } from 'lucide-react';
import NutritionTargetCard from '../NutritionTargetCard';
import { ACTIVITY_LEVELS, COMMON_ALLERGIES, GOALS } from '../../utils/nutritionCalculator';
import { ProfileInput } from './ProfileInfoTab';

const ProfileStatBox = ({ label, value, tone = 'gray' }) => {
  const tones = tone === 'red' ? 'border-red-100 bg-red-50 text-red-700' : 'bg-gray-50 text-dark';
  return (
    <div className={`rounded-2xl p-4 ${tones}`}>
      <p className="mb-1 text-sm text-gray-500">{label}</p>
      <p className="text-lg font-bold">{value}</p>
    </div>
  );
};

const ProfileHealthTab = ({
  healthProfile,
  healthData,
  setHealthData,
  editing,
  setEditing,
  onSubmitHealth,
}) => (
  <div className="space-y-6">
    <NutritionTargetCard healthProfile={healthProfile} />

    <section className="rounded-3xl border border-gray-100 bg-white p-8 shadow-3d">
      <div className="mb-6 flex items-center justify-between border-b pb-4">
        <div>
          <h3 className="flex items-center gap-2 text-2xl font-bold text-dark">
            <Activity className="text-primary" />
            Thông Số Thể Trạng &amp; Hồ Sơ Dinh Dưỡng
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">Dữ liệu được bảo mật và dùng để cá nhân hóa thực đơn &amp; cảnh báo an toàn</p>
        </div>
        <button
          onClick={() => setEditing(!editing)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border border-gray-200 transition-colors hover:border-primary hover:text-primary"
        >
          {editing ? <><Save size={16} /> Đang sửa</> : <><Edit3 size={16} /> Cập nhật hồ sơ</>}
        </button>
      </div>

      {editing ? (
        <form onSubmit={onSubmitHealth} className="space-y-5">
          <div className="grid gap-4 md:grid-cols-3">
            <ProfileInput
              label="Tuổi"
              value={healthData.age}
              onChange={(value) => setHealthData({ ...healthData, age: value })}
              required
              type="number"
            />
            <ProfileInput
              label="Cân nặng (kg)"
              value={healthData.weight}
              onChange={(value) => setHealthData({ ...healthData, weight: value })}
              required
              type="number"
            />
            <ProfileInput
              label="Chiều cao (cm)"
              value={healthData.height}
              onChange={(value) => setHealthData({ ...healthData, height: value })}
              required
              type="number"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-gray-700">Giới tính sinh học</span>
              <select
                value={healthData.gender}
                onChange={(e) => setHealthData({ ...healthData, gender: e.target.value })}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value="male">Nam (Male)</option>
                <option value="female">Nữ (Female)</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-gray-700">Mức độ vận động thể chất</span>
              <select
                value={healthData.activityLevel}
                onChange={(e) => setHealthData({ ...healthData, activityLevel: e.target.value })}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              >
                {ACTIVITY_LEVELS.map((act) => (
                  <option key={act.value} value={act.value}>
                    {act.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-gray-700">Mục tiêu dinh dưỡng</span>
              <select
                value={healthData.goal}
                onChange={(e) => setHealthData({ ...healthData, goal: e.target.value })}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              >
                {GOALS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-gray-700">Chế độ ăn ưa thích</span>
              <select
                value={healthData.dietType}
                onChange={(e) => setHealthData({ ...healthData, dietType: e.target.value })}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value="Bình thường">Bình thường (Đa dạng)</option>
                <option value="Ăn chay">Ăn chay (Vegetarian)</option>
                <option value="Eat clean">Eat Clean / Healthy</option>
                <option value="Low carb / Keto">Low Carb / Keto</option>
                <option value="Tiểu đường">Thực đơn cho người tiểu đường</option>
              </select>
            </label>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="block text-sm font-semibold text-gray-700">
                Dị ứng thực phẩm (Hệ thống sẽ tự động cảnh báo khi thêm món vào giỏ)
              </span>
              <span className="text-xs text-rose-500 font-medium flex items-center gap-1">
                <ShieldAlert size={14} /> Tự động cảnh báo
              </span>
            </div>
            <input
              type="text"
              placeholder="Nhập dị ứng (phân tách bằng dấu phẩy, ví dụ: Tôm, Đậu phộng...)"
              className="w-full rounded-xl border px-4 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              value={healthData.allergies}
              onChange={(e) => setHealthData({ ...healthData, allergies: e.target.value })}
            />

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] text-gray-400">Chọn nhanh:</span>
              {COMMON_ALLERGIES.map((item) => {
                const isSelected = healthData.allergies.toLowerCase().includes(item.toLowerCase().split(' ')[0]);
                return (
                  <button
                    type="button"
                    key={item}
                    onClick={() => {
                      const current = healthData.allergies ? healthData.allergies.split(',').map((s) => s.trim()).filter(Boolean) : [];
                      if (!current.includes(item)) {
                        setHealthData({ ...healthData, allergies: [...current, item].join(', ') });
                      }
                    }}
                    className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all ${
                      isSelected
                        ? 'bg-rose-500 text-white border-rose-500 font-semibold'
                        : 'bg-gray-50 hover:bg-rose-50 text-gray-600 border-gray-200'
                    }`}
                  >
                    + {item}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-gray-700">Bệnh lý nền hoặc lưu ý y tế</span>
            <textarea
              rows="2"
              placeholder="Ví dụ: Tiểu đường type 2, cao huyết áp, đau dạ dày, gout..."
              className="w-full rounded-xl border px-4 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              value={healthData.conditions}
              onChange={(event) => setHealthData({ ...healthData, conditions: event.target.value })}
            />
          </label>

          <div className="pt-2 flex gap-3">
            <button
              type="submit"
              className="rounded-xl bg-primary px-6 py-2.5 font-bold text-white transition-colors hover:bg-primary-dark shadow-md shadow-primary-light"
            >
              Lưu và Tính toán lại chỉ số
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-xl border border-gray-200 px-5 py-2.5 font-medium text-gray-600 hover:bg-gray-50"
            >
              Hủy
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <ProfileStatBox
              label="Tuổi & Giới tính"
              value={healthData.age ? `${healthData.age} tuổi (${healthData.gender === 'female' ? 'Nữ' : 'Nam'})` : 'Chưa cập nhật'}
            />
            <ProfileStatBox
              label="Chỉ số cơ thể"
              value={healthData.weight && healthData.height ? `${healthData.weight}kg / ${healthData.height}cm` : 'Chưa cập nhật'}
            />
            <ProfileStatBox
              label="Mức độ vận động"
              value={ACTIVITY_LEVELS.find((a) => a.value === healthData.activityLevel)?.label || 'Ít vận động'}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <ProfileStatBox
              label="Mục tiêu sức khỏe"
              value={GOALS.find((g) => g.value === healthData.goal)?.label || healthData.goal || 'Duy trì cân nặng'}
            />
            <ProfileStatBox
              label="Chế độ ăn ưa chuộng"
              value={healthData.dietType || 'Bình thường'}
            />
          </div>

          <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200/80">
            <div className="flex items-center gap-2 text-rose-700 font-bold text-sm mb-2">
              <ShieldAlert size={18} />
              Dị ứng thực phẩm đăng ký:
            </div>
            {healthProfile?.allergies?.length ? (
              <div className="flex flex-wrap gap-2">
                {healthProfile.allergies.map((alg, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 rounded-full text-xs font-bold bg-white text-rose-700 border border-rose-200 shadow-sm"
                  >
                    ⚠️ {alg}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-rose-600">Bạn chưa đăng ký danh mục dị ứng nào. Nhấn &quot;Cập nhật hồ sơ&quot; để thêm.</p>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80">
            <p className="text-xs font-bold text-amber-800 uppercase tracking-wider mb-1">Bệnh lý nền / Lưu ý dinh dưỡng:</p>
            <p className="text-sm font-medium text-amber-900">
              {healthProfile?.conditions?.length
                ? healthProfile.conditions.join(', ')
                : 'Không có lưu ý đặc biệt'}
            </p>
          </div>
        </div>
      )}
    </section>
  </div>
);

export default ProfileHealthTab;
