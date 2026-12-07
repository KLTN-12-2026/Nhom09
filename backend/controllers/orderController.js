import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Food from '../models/Food.js';
import sendOrderConfirmationEmail from '../utils/sendEmail.js';
import { getDiscountRateForTier } from '../utils/loyaltyHelpers.js';
import { emitOrderCreated, emitOrderUpdated } from '../utils/socketEmitter.js';

const allowedPaymentMethods = new Set(['COD', 'BANK', 'MOMO', 'VNPAY']);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getEffectiveFoodPrice = (food) => {
  const basePrice = Number(food?.price) || 0;
  const discountPrice = Number(food?.discountPrice);
  if (Number.isFinite(discountPrice) && discountPrice > 0 && discountPrice < basePrice) {
    return discountPrice;
  }
  return basePrice;
};

const rollbackReservedInventory = async (reservations = []) => {
  if (reservations.length === 0) return;

  const operations = reservations.map(({ foodId, quantity, hasNumericStock }) => ({
    updateOne: {
      filter: { _id: foodId },
      update: {
        $inc: {
          soldCount: -quantity,
          ...(hasNumericStock ? { stock: quantity } : {}),
        },
      },
    },
  }));

  await Food.bulkWrite(operations).catch((err) =>
    console.error('Inventory rollback failed:', err.message),
  );
};

export const addOrderItems = async (req, res) => {
  const reservedInventory = [];

  try {
    const { items, shippingAddress, phone, paymentMethod, totalAmount, note, email } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'No order items' });
    }

    if (!email) {
      return res.status(400).json({ message: 'Vui lòng cung cấp email nhận thông báo' });
    }

    if (!emailPattern.test(String(email).trim())) {
      return res.status(400).json({ message: 'Email nhận thông báo không hợp lệ' });
    }

    if (!String(shippingAddress || '').trim() || !String(phone || '').trim()) {
      return res.status(400).json({ message: 'Địa chỉ giao hàng và số điện thoại là bắt buộc' });
    }

    if (paymentMethod && !allowedPaymentMethods.has(paymentMethod)) {
      return res.status(400).json({ message: 'Phương thức thanh toán không hợp lệ' });
    }

    const quantityByFoodId = new Map();
    for (const item of items) {
      const rawFoodId = item?.food?.toString?.() || '';
      const qty = Number(item?.quantity);
      if (!mongoose.Types.ObjectId.isValid(rawFoodId) || !Number.isInteger(qty) || qty <= 0) {
        return res.status(400).json({ message: 'Dữ liệu món ăn không hợp lệ' });
      }
      quantityByFoodId.set(rawFoodId, (quantityByFoodId.get(rawFoodId) || 0) + qty);
    }

    const uniqueFoodIds = Array.from(quantityByFoodId.keys());
    const foods = await Food.find({ _id: { $in: uniqueFoodIds } })
      .select('name price discountPrice images stock isAvailable')
      .lean();
    const foodById = new Map(foods.map((food) => [food._id.toString(), food]));

    for (const [foodId, totalQty] of quantityByFoodId.entries()) {
      const food = foodById.get(foodId);
      if (!food || food.isAvailable === false) {
        return res.status(400).json({ message: `Món "${food?.name || 'ăn'}" hiện đang tạm ngưng phục vụ.` });
      }
      if (typeof food.stock === 'number' && food.stock < totalQty) {
        return res.status(400).json({
          message: `Món "${food.name}" chỉ còn ${food.stock} phần trong kho (bạn đặt ${totalQty} phần).`,
        });
      }
    }

    const normalizedItems = Array.from(quantityByFoodId.entries()).map(([foodId, quantity]) => {
      const food = foodById.get(foodId);
      return {
        food: food._id,
        name: food.name,
        price: getEffectiveFoodPrice(food),
        quantity,
        image: food.images?.[0],
      };
    });

    const calculatedTotal = normalizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const discountRate = getDiscountRateForTier(req.user.tier);
    const expectedTotal = Math.round(calculatedTotal * (1 - discountRate));
    const submittedTotal = Number(totalAmount);

    if (!Number.isFinite(submittedTotal) || Math.abs(submittedTotal - expectedTotal) > 1) {
      return res.status(400).json({ message: 'Order total is invalid' });
    }

    for (const [foodId, quantity] of quantityByFoodId.entries()) {
      const food = foodById.get(foodId);
      const hasNumericStock = typeof food.stock === 'number';
      const updatedFood = await Food.findOneAndUpdate(
        {
          _id: foodId,
          isAvailable: { $ne: false },
          ...(hasNumericStock ? { stock: { $gte: quantity } } : {}),
        },
        {
          $inc: {
            soldCount: quantity,
            ...(hasNumericStock ? { stock: -quantity } : {}),
          },
        },
        { new: true },
      );

      if (!updatedFood) {
        await rollbackReservedInventory(reservedInventory);
        return res.status(400).json({
          message: `Món "${food.name}" không đủ số lượng trong kho hoặc đã tạm ngưng phục vụ.`,
        });
      }

      reservedInventory.push({ foodId, quantity, hasNumericStock });
    }

    const recipientEmail = String(email).trim().toLowerCase();
    const order = new Order({
      user: req.user._id,
      items: normalizedItems,
      shippingAddress: String(shippingAddress).trim(),
      phone: String(phone).trim(),
      email: recipientEmail,
      paymentMethod: paymentMethod || 'COD',
      totalAmount: expectedTotal,
      note,
    });

    const createdOrder = await order.save();

    const io = req.app.get('io');
    if (io) {
      await createdOrder.populate('user', 'id name');
      emitOrderCreated(io, createdOrder);
    }

    sendOrderConfirmationEmail(createdOrder, recipientEmail).catch((err) =>
      console.warn('Gửi email xác nhận nền gặp lỗi:', err?.message || err),
    );

    return res.status(201).json({
      ...createdOrder.toObject(),
      emailNotificationSent: true,
    });
  } catch (error) {
    await rollbackReservedInventory(reservedInventory);
    return res.status(500).json({ message: error.message });
  }
};

export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    return res.json(orders);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getOrderById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Order not found' });
    }
    const order = await Order.findById(req.params.id).populate('user', 'name email').lean();

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const orderUserId = order.user?._id?.toString() || order.user?.toString();
    if (orderUserId && orderUserId !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }

    return res.json(order);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const cancelOrder = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }

    const orderUserId = order.user?._id?.toString() || order.user?.toString();
    if (orderUserId && orderUserId !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Không có quyền thao tác trên đơn hàng này.' });
    }
    if (order.orderStatus !== 'pending') {
      return res.status(400).json({ message: 'Chỉ có thể hủy đơn hàng đang ở trạng thái chờ xác nhận.' });
    }
    if (order.paymentStatus === 'paid') {
      return res.status(400).json({
        message: 'Đơn hàng đã được thanh toán trực tuyến. Vui lòng liên hệ hotline FoodCare để được hỗ trợ hủy và hoàn tiền.',
      });
    }

    order.orderStatus = 'cancelled';
    const updatedOrder = await order.save();

    if (Array.isArray(order.items) && order.items.length > 0) {
      const restoreOperations = order.items.flatMap((item) => [
        {
          updateOne: {
            filter: { _id: item.food, stock: { $type: 'number' } },
            update: { $inc: { stock: item.quantity } },
          },
        },
        {
          updateOne: {
            filter: { _id: item.food, soldCount: { $gte: item.quantity } },
            update: { $inc: { soldCount: -item.quantity } },
          },
        },
      ]);
      await Food.bulkWrite(restoreOperations).catch((err) =>
        console.error('Stock restore failed:', err.message),
      );
    }

    const io = req.app.get('io');
    emitOrderUpdated(io, updatedOrder);

    return res.json(updatedOrder);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
