import { OrderDetailModal } from './OrdersTab';
import { CategoryFormModal, FoodFormModal } from './FoodsTab';
import { UserEditModal } from './UsersTab';
import { AILogDetailModal } from './AILogsTab';

const AdminModals = ({
  selectedAILog,
  setSelectedAILog,
  handleDeleteAILog,
  selectedOrder,
  setSelectedOrder,
  handleUpdateStatus,
  handleUpdatePaymentStatus,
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
  isCategoryModalOpen,
  setIsCategoryModalOpen,
  handleCreateCategory,
  categoryForm,
  setCategoryForm,
  editingUser,
  closeUserForm,
  handleUpdateUserInfo,
  userForm,
  setUserForm,
  userFormError,
}) => (
  <>
    <AILogDetailModal
      selectedAILog={selectedAILog}
      onClose={() => setSelectedAILog(null)}
      onDeleteLog={handleDeleteAILog}
    />

    <OrderDetailModal
      selectedOrder={selectedOrder}
      onClose={() => setSelectedOrder(null)}
      onUpdateStatus={handleUpdateStatus}
      onUpdatePaymentStatus={handleUpdatePaymentStatus}
    />

    <FoodFormModal
      editingFood={editingFood}
      closeFoodForm={closeFoodForm}
      handleSaveFood={handleSaveFood}
      foodForm={foodForm}
      setFoodForm={setFoodForm}
      categories={categories}
      foodImageInputRef={foodImageInputRef}
      handleFoodImageUpload={handleFoodImageUpload}
      foodImageUploading={foodImageUploading}
      saving={saving}
    />

    <CategoryFormModal
      isOpen={isCategoryModalOpen}
      onClose={() => setIsCategoryModalOpen(false)}
      handleCreateCategory={handleCreateCategory}
      categoryForm={categoryForm}
      setCategoryForm={setCategoryForm}
      saving={saving}
    />

    <UserEditModal
      editingUser={editingUser}
      closeUserForm={closeUserForm}
      handleUpdateUserInfo={handleUpdateUserInfo}
      userForm={userForm}
      setUserForm={setUserForm}
      userFormError={userFormError}
      saving={saving}
    />
  </>
);

export default AdminModals;
