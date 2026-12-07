import { useReducer, useEffect, useState, useRef } from 'react';
import { toast } from 'react-toastify';
import { useAuth } from '../hooks/useAuth';
import { CartContext } from '../hooks/useCart';
import { checkFoodHealthConflict } from '../utils/nutritionCalculator';
import AllergyWarningModal from '../components/AllergyWarningModal';

const getStoredCartItems = () => {
  try {
    return JSON.parse(localStorage.getItem('cartItems')) || [];
  } catch {
    localStorage.removeItem('cartItems');
    return [];
  }
};

const getEffectivePrice = (item) => {
  const basePrice = Number(item?.price) || 0;
  const discountPrice = Number(item?.discountPrice);
  if (Number.isFinite(discountPrice) && discountPrice > 0 && discountPrice < basePrice) {
    return discountPrice;
  }
  return basePrice;
};

const cartReducer = (state, action) => {
  switch (action.type) {
    case 'ADD_TO_CART': {
      const foodId = action.payload._id || action.payload.food;
      const effectivePrice = getEffectivePrice(action.payload);
      const existingItem = state.cartItems.find(item => item.food === foodId);
      if (existingItem) {
        return {
          ...state,
          cartItems: state.cartItems.map(item =>
            item.food === foodId ? { ...item, price: effectivePrice, quantity: item.quantity + 1 } : item
          ),
        };
      }
      return {
        ...state,
        cartItems: [...state.cartItems, { ...action.payload, price: effectivePrice, food: foodId, quantity: 1 }],
      };
    }
    case 'REMOVE_FROM_CART':
      return {
        ...state,
        cartItems: state.cartItems.filter(item => item.food !== action.payload),
      };
    case 'UPDATE_QUANTITY': {
      const { id, quantity } = action.payload;
      if (quantity <= 0) {
        return { ...state, cartItems: state.cartItems.filter(item => item.food !== id) };
      }
      return {
        ...state,
        cartItems: state.cartItems.map(item =>
          item.food === id ? { ...item, quantity } : item
        ),
      };
    }
    case 'CLEAR_CART':
      return { ...state, cartItems: [] };
    case 'REORDER': {

      const newItems = action.payload.map((item) => ({
        food: item.food?.toString?.() || item.food,
        name: item.name,
        price: item.price,
        images: item.image ? [item.image] : [],
        quantity: item.quantity,
        isAvailable: true,
      }));
      return { ...state, cartItems: newItems };
    }
    default:
      return state;
  }
};

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(cartReducer, {
    cartItems: getStoredCartItems(),
  });
  const [allergyModal, setAllergyModal] = useState({
    isOpen: false,
    food: null,
    warnings: [],
  });

  useEffect(() => {
    localStorage.setItem('cartItems', JSON.stringify(state.cartItems));
  }, [state.cartItems]);

  const prevUserRef = useRef(user);
  useEffect(() => {
    if (prevUserRef.current && !user) {
      dispatch({ type: 'CLEAR_CART' });
    }
    prevUserRef.current = user;
  }, [user]);

  const addToCart = (item, bypassWarning = false) => {
    if (!item) return;

    if (item.isAvailable === false) {
      toast.error('Món ăn này hiện đang tạm hết, không thể thêm vào giỏ hàng!', {
        position: "top-right",
        autoClose: 2500,
        hideProgressBar: true,
        closeOnClick: true,
        pauseOnHover: false,
        draggable: true,
        theme: "light",
      });
      return;
    }

    if (!bypassWarning && user?.healthProfile) {
      const { hasConflict, warnings } = checkFoodHealthConflict(item, user.healthProfile);
      if (hasConflict) {
        setAllergyModal({
          isOpen: true,
          food: item,
          warnings,
        });
        return;
      }
    }

    dispatch({ type: 'ADD_TO_CART', payload: item });
    toast.success('Đã thêm vào giỏ hàng thành công!', {
      position: "top-right",
      autoClose: 1500,
      hideProgressBar: true,
      closeOnClick: true,
      pauseOnHover: false,
      draggable: true,
      theme: "light",
    });
  };

  const handleConfirmAddWithWarning = () => {
    if (allergyModal.food) {
      addToCart(allergyModal.food, true);
    }
    setAllergyModal({ isOpen: false, food: null, warnings: [] });
  };

  const handleCloseAllergyModal = () => {
    setAllergyModal({ isOpen: false, food: null, warnings: [] });
  };

  const removeFromCart = (id) => {
    dispatch({ type: 'REMOVE_FROM_CART', payload: id });
  };

  const updateQuantity = (id, quantity) => {
    dispatch({ type: 'UPDATE_QUANTITY', payload: { id, quantity } });
  };

  const clearCart = () => {
    dispatch({ type: 'CLEAR_CART' });
  };

  const reorder = (orderItems) => {
    dispatch({ type: 'REORDER', payload: orderItems });
    toast.success(`Đã thêm ${orderItems.length} món vào giỏ hàng!`, {
      position: 'top-right',
      autoClose: 2000,
      hideProgressBar: true,
      theme: 'light',
    });
  };

  return (
    <CartContext.Provider value={{ cartItems: state.cartItems, addToCart, removeFromCart, updateQuantity, clearCart, reorder }}>
      {children}
      <AllergyWarningModal
        isOpen={allergyModal.isOpen}
        food={allergyModal.food}
        warnings={allergyModal.warnings}
        onClose={handleCloseAllergyModal}
        onConfirm={handleConfirmAddWithWarning}
      />
    </CartContext.Provider>
  );
};

