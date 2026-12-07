import { Edit3, Eye, EyeOff, ImagePlus, Package, Plus, Search, Trash2, Upload } from 'lucide-react';
import { formatCurrency } from './adminConstants';
import { Modal } from './AdminSharedUI';

export const FoodFormModal = ({
  editingFood,
  closeFoodForm,
  handleSaveFood,
  foodForm,
  setFoodForm,
  categories,
  foodImageInputRef,
  handleFoodImageUpload,
  foodImageUploading,
  saving,
}) => {
  if (editingFood === null) return null;

  return (
    <Modal
      title={editingFood?._id ? `Cập nhật món: ${editingFood.name}` : 'Thêm món ăn mới vào thực đơn'}
      onClose={closeFoodForm}
    >
      <form onSubmit={handleSaveFood} className="space-y-6">
        <div className="space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#16845B]">1. Thông tin cơ bản</span>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-[#17231D] mb-1.5">Tên món ăn *</label>
              <input
                value={foodForm.name}
                onChange={(e) => setFoodForm({ ...foodForm, name: e.target.value })}
                required
                placeholder="Ví dụ: Salad ức gà sốt mè rang"
                className="h-10 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3.5 text-xs text-[#17231D] outline-none focus:border-[#16845B] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#17231D] mb-1.5">Danh mục *</label>
              <select
                value={foodForm.category}
                onChange={(e) => setFoodForm({ ...foodForm, category: e.target.value })}
                required
                className="h-10 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3.5 text-xs text-[#17231D] outline-none focus:border-[#16845B] focus:bg-white"
              >
                <option value="">Chọn danh mục</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#17231D] mb-1.5">Giá bán (VNĐ) *</label>
              <input
                type="number"
                min="0"
                value={foodForm.price}
                onChange={(e) => setFoodForm({ ...foodForm, price: e.target.value })}
                required
                placeholder="45000"
                className="h-10 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3.5 text-xs text-[#17231D] outline-none focus:border-[#16845B] focus:bg-white"
              />
            </div>
            <div className="flex items-center gap-6 pt-5">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#17231D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={foodForm.isAvailable}
                  onChange={(e) => setFoodForm({ ...foodForm, isAvailable: e.target.checked })}
                  className="h-4 w-4 rounded accent-[#16845B]"
                />
                Đang mở bán
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#17231D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={foodForm.isVegetarian}
                  onChange={(e) => setFoodForm({ ...foodForm, isVegetarian: e.target.checked })}
                  className="h-4 w-4 rounded accent-[#16845B]"
                />
                Món chay 🌱
              </label>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#16845B]">2. Hình ảnh món ăn</span>
          <div className="flex gap-4 items-start">
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[#E8EEE9] bg-slate-50 flex items-center justify-center">
              {foodForm.image ? (
                <img src={foodForm.image} alt="preview" className="h-full w-full object-cover" />
              ) : (
                <ImagePlus size={24} className="text-slate-300" />
              )}
            </div>
            <div className="flex-1 space-y-2">
              <input
                ref={foodImageInputRef}
                type="file"
                accept="image/*"
                onChange={handleFoodImageUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => foodImageInputRef.current?.click()}
                disabled={foodImageUploading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3 py-2 text-xs font-semibold text-[#17231D] hover:bg-slate-100 transition-colors"
              >
                <Upload size={14} />
                {foodImageUploading ? 'Đang nén & tải ảnh...' : 'Chọn ảnh từ máy (Tự động tối ưu)'}
              </button>
              <input
                value={foodForm.image}
                onChange={(e) => setFoodForm({ ...foodForm, image: e.target.value })}
                placeholder="Hoặc nhập link URL ảnh (https://...)"
                className="h-9 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3 text-xs text-[#17231D] outline-none focus:border-[#16845B] focus:bg-white"
              />
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#16845B]">3. Mô tả &amp; Thành phần</span>
          <div>
            <label className="block text-xs font-bold text-[#17231D] mb-1.5">Giới thiệu món</label>
            <textarea
              rows="2"
              value={foodForm.description}
              onChange={(e) => setFoodForm({ ...foodForm, description: e.target.value })}
              placeholder="Mô tả hương vị, nguồn gốc nguyên liệu sạch..."
              className="w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] p-3 text-xs text-[#17231D] outline-none focus:border-[#16845B] focus:bg-white resize-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#17231D] mb-1.5">Nguyên liệu (cách nhau bằng dấu phẩy)</label>
            <input
              value={foodForm.ingredients}
              onChange={(e) => setFoodForm({ ...foodForm, ingredients: e.target.value })}
              placeholder="Ức gà, Xà lách lolo, Cà chua bi, Sốt mè rang"
              className="h-10 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3.5 text-xs text-[#17231D] outline-none focus:border-[#16845B] focus:bg-white"
            />
          </div>
        </div>

        <div className="space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#16845B]">4. Thành phần dinh dưỡng</span>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-[11px] font-bold text-[#17231D] mb-1">🔥 Calo (kcal)</label>
              <input
                type="number"
                min="0"
                value={foodForm.calories}
                onChange={(e) => setFoodForm({ ...foodForm, calories: e.target.value })}
                placeholder="350"
                className="h-9 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3 text-xs text-[#17231D] outline-none focus:border-[#16845B] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#17231D] mb-1">🥩 Protein (g)</label>
              <input
                type="number"
                min="0"
                value={foodForm.protein}
                onChange={(e) => setFoodForm({ ...foodForm, protein: e.target.value })}
                placeholder="28"
                className="h-9 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3 text-xs text-[#17231D] outline-none focus:border-[#16845B] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#17231D] mb-1">🌾 Carbs (g)</label>
              <input
                type="number"
                min="0"
                value={foodForm.carbs}
                onChange={(e) => setFoodForm({ ...foodForm, carbs: e.target.value })}
                placeholder="15"
                className="h-9 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3 text-xs text-[#17231D] outline-none focus:border-[#16845B] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#17231D] mb-1">💧 Fat (g)</label>
              <input
                type="number"
                min="0"
                value={foodForm.fat}
                onChange={(e) => setFoodForm({ ...foodForm, fat: e.target.value })}
                placeholder="8"
                className="h-9 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3 text-xs text-[#17231D] outline-none focus:border-[#16845B] focus:bg-white"
              />
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#16845B]">5. Tags sức khỏe &amp; Cảnh báo</span>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold text-[#17231D] mb-1">Tags (Ít đường, Giàu đạm...)</label>
              <input
                value={foodForm.healthTags}
                onChange={(e) => setFoodForm({ ...foodForm, healthTags: e.target.value })}
                placeholder="Giàu protein, Không gluten"
                className="h-9 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3 text-xs text-[#17231D] outline-none focus:border-[#16845B] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#17231D] mb-1">Cảnh báo dị ứng (nếu có)</label>
              <input
                value={foodForm.warningFor}
                onChange={(e) => setFoodForm({ ...foodForm, warningFor: e.target.value })}
                placeholder="Đậu phộng, Hải sản"
                className="h-9 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3 text-xs text-[#17231D] outline-none focus:border-[#16845B] focus:bg-white"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-[#E8EEE9]">
          <button
            type="button"
            onClick={closeFoodForm}
            className="rounded-xl border border-[#E8EEE9] px-4 py-2 text-xs font-semibold text-[#758278] hover:bg-slate-50 transition-colors"
          >
            Hủy bỏ
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#16845B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#116344] transition-colors disabled:opacity-60 shadow-xs"
          >
            {saving ? 'Đang lưu...' : 'Lưu món ăn'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export const CategoryFormModal = ({
  isOpen,
  onClose,
  handleCreateCategory,
  categoryForm,
  setCategoryForm,
  saving,
}) => {
  if (!isOpen) return null;

  return (
    <Modal title="Thêm danh mục thực đơn mới" onClose={onClose}>
      <form onSubmit={handleCreateCategory} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#17231D] mb-1.5">Tên danh mục *</label>
          <input
            value={categoryForm.name}
            onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
            required
            placeholder="Ví dụ: Salad giảm cân, Cơm gạo lứt, Nước ép detox"
            className="h-10 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3.5 text-xs text-[#17231D] outline-none focus:border-[#16845B] focus:bg-white"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#17231D] mb-1.5">Mô tả ngắn</label>
          <textarea
            rows="3"
            value={categoryForm.description}
            onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
            placeholder="Mô tả tiêu chuẩn và tính chất của các món trong nhóm này..."
            className="w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] p-3 text-xs text-[#17231D] outline-none focus:border-[#16845B] focus:bg-white resize-none"
          />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E8EEE9] px-4 py-2 text-xs font-semibold text-[#758278] hover:bg-slate-50 transition-colors"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#16845B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#116344] transition-colors disabled:opacity-60 shadow-xs"
          >
            {saving ? 'Đang lưu...' : 'Tạo danh mục'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

const FoodsTab = ({
  setIsCategoryModalOpen,
  openFoodForm,
  categorySummaries,
  selectedCategory,
  setSelectedCategory,
  foodSearchTerm,
  setFoodSearchTerm,
  availabilityFilter,
  setAvailabilityFilter,
  filteredFoods,
  handleToggleAvailability,
  handleDeleteFood,
}) => (
  <div className="space-y-5">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#17231D]">Quản lý thực đơn</h1>
        <p className="text-xs text-[#758278]">Danh mục, món ăn healthy, giá bán và thành phần dinh dưỡng AI</p>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => setIsCategoryModalOpen(true)}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E8EEE9] bg-white px-4 text-xs font-semibold text-[#17231D] hover:bg-[#F7F9F6] transition-colors shadow-2xs"
        >
          <Plus size={15} /> Danh mục
        </button>
        <button
          onClick={() => openFoodForm()}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#16845B] px-4 text-xs font-semibold text-white hover:bg-[#116344] transition-colors shadow-xs"
        >
          <Plus size={15} /> Thêm món mới
        </button>
      </div>
    </div>

    <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
      {categorySummaries.map((cat) => (
        <button
          key={cat._id}
          onClick={() => setSelectedCategory(cat._id)}
          className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 font-semibold transition-all ${
            selectedCategory === cat._id
              ? 'bg-[#16845B] text-white shadow-xs'
              : 'bg-white border border-[#E8EEE9] text-[#758278] hover:text-[#17231D] hover:bg-[#F7F9F6]'
          }`}
        >
          <span>{cat.name}</span>
          <span
            className={`rounded-full px-1.5 py-0.2 text-[10px] ${
              selectedCategory === cat._id ? 'bg-white/20 text-white' : 'bg-slate-100 text-[#758278]'
            }`}
          >
            {cat.count}
          </span>
        </button>
      ))}
    </div>

    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#E8EEE9] bg-white p-4 shadow-xs">
      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#758278]" size={16} />
        <input
          type="text"
          placeholder="Tìm tên món, nguyên liệu, mô tả..."
          value={foodSearchTerm}
          onChange={(e) => setFoodSearchTerm(e.target.value)}
          className="h-10 w-full rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] pl-10 pr-4 text-xs font-medium text-[#17231D] outline-none transition focus:border-[#16845B] focus:bg-white"
        />
      </div>
      <div className="flex items-center gap-3">
        <select
          value={availabilityFilter}
          onChange={(e) => setAvailabilityFilter(e.target.value)}
          className="h-10 rounded-xl border border-[#E8EEE9] bg-[#F7F9F6] px-3 text-xs font-semibold text-[#17231D] outline-none focus:border-[#16845B]"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="active">Đang bán</option>
          <option value="hidden">Tạm ngưng bán</option>
        </select>
        <span className="text-xs text-[#758278]">
          Hiển thị <span className="font-bold text-[#17231D]">{filteredFoods.length}</span> món
        </span>
      </div>
    </div>

    {filteredFoods.length > 0 ? (
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredFoods.map((food) => (
          <div
            key={food._id}
            className="group rounded-2xl border border-[#E8EEE9] bg-white p-4 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="relative h-44 w-full overflow-hidden rounded-xl bg-slate-100 mb-3 border border-[#E8EEE9]/60">
                <img
                  src={food.images?.[0] || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=800&auto=format&fit=crop'}
                  alt={food.name}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-2 left-2 flex items-center gap-1.5">
                  <span className="rounded-lg bg-black/60 backdrop-blur-xs px-2 py-0.5 text-[10px] font-bold text-white">
                    {food.category?.name || 'Món ăn'}
                  </span>
                  {food.isVegetarian && (
                    <span className="rounded-lg bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                      🌱 Chay
                    </span>
                  )}
                </div>
                <span
                  className={`absolute top-2 right-2 rounded-lg px-2 py-0.5 text-[10px] font-bold shadow-xs ${
                    food.isAvailable !== false ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                  }`}
                >
                  {food.isAvailable !== false ? 'Đang bán' : 'Tạm ẩn'}
                </span>
              </div>

              <div className="flex items-start justify-between gap-2 mb-1.5">
                <h3 className="font-bold text-sm text-[#17231D] line-clamp-1">{food.name}</h3>
                <span className="shrink-0 font-bold text-sm text-[#16845B]">{formatCurrency(food.price)}</span>
              </div>

              <p className="text-xs text-[#758278] line-clamp-2 mb-3">
                {food.description || 'Chưa có thông tin mô tả chi tiết.'}
              </p>

              {food.nutrition && (
                <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#F7F9F6] p-2 text-center text-[10px] font-semibold text-[#758278] mb-4">
                  <div>
                    <p className="text-[#17231D] font-bold">{food.nutrition.calories || '—'}</p>
                    <p className="text-[9px]">Kcal</p>
                  </div>
                  <div>
                    <p className="text-[#17231D] font-bold">{food.nutrition.protein || '—'}g</p>
                    <p className="text-[9px]">Đạm</p>
                  </div>
                  <div>
                    <p className="text-[#17231D] font-bold">{food.nutrition.carbs || '—'}g</p>
                    <p className="text-[9px]">Carb</p>
                  </div>
                  <div>
                    <p className="text-[#17231D] font-bold">{food.nutrition.fat || '—'}g</p>
                    <p className="text-[9px]">Béo</p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-[#E8EEE9]">
              <button
                onClick={() => handleToggleAvailability(food)}
                title={food.isAvailable !== false ? 'Tạm ngưng bán món này' : 'Mở bán lại'}
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                  food.isAvailable !== false
                    ? 'border-amber-200 text-amber-700 hover:bg-amber-50'
                    : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                }`}
              >
                {food.isAvailable !== false ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
              <button
                onClick={() => openFoodForm(food)}
                className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#E8EEE9] text-xs font-semibold text-[#17231D] hover:bg-[#E8F5EE] hover:text-[#116344] transition-colors"
              >
                <Edit3 size={14} /> Chỉnh sửa
              </button>
              <button
                onClick={() => handleDeleteFood(food._id)}
                title="Ẩn món ăn"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
    ) : (
      <div className="rounded-2xl border border-dashed border-[#E8EEE9] bg-white p-12 text-center">
        <Package className="mx-auto mb-3 text-[#758278]/40" size={36} />
        <p className="font-bold text-sm text-[#17231D]">Không tìm thấy món ăn nào</p>
        <p className="mt-1 text-xs text-[#758278]">Thử đổi danh mục lọc hoặc thêm món mới vào thực đơn.</p>
      </div>
    )}
  </div>
);

export default FoodsTab;
