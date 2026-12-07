import mongoose from 'mongoose';
import Order from '../models/Order.js';
import User from '../models/User.js';
import Food from '../models/Food.js';
import Notification from '../models/Notification.js';
import { getAdminEmails, isAdminEmail } from '../utils/securityHelpers.js';
import { syncUserLoyaltyStats } from '../utils/loyaltyHelpers.js';
import { emitAdminNotification, emitOrderUpdated } from '../utils/socketEmitter.js';

export const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'preparing',
  'shipping',
  'completed',
  'cancelled',
];

export const getDashboardStats = async (req, res) => {
  try {
    const [totalOrders, totalUsers, totalFoods, revenueAgg, recentOrders] = await Promise.all([
      Order.countDocuments(),
      User.countDocuments(),
      Food.countDocuments(),
      Order.aggregate([
        {
          $match: {
            paymentStatus: 'paid',
            orderStatus: { $ne: 'cancelled' },
          },
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$totalAmount' },
          },
        },
      ]),
      Order.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('user', 'name email')
        .lean(),
    ]);

    const totalRevenue = revenueAgg[0]?.totalRevenue || 0;

    return res.json({
      totalOrders,
      totalUsers,
      totalFoods,
      totalRevenue,
      recentOrders,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getAdminOrders = async (req, res) => {
  try {
    const query = Order.find().populate('user', 'id name').sort({ createdAt: -1 }).lean();
    if (req.query.limit) {
      const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
      const page = Math.max(Number(req.query.page) || 1, 1);
      const [total, orders] = await Promise.all([
        Order.countDocuments(),
        query.limit(limit).skip(limit * (page - 1)),
      ]);
      res.set('X-Total-Count', String(total));
      return res.json(orders);
    }
    const orders = await query;
    return res.json(orders);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (!ORDER_STATUSES.includes(req.body.status)) {
      return res.status(400).json({ message: 'Trang thai don hang khong hop le.' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.orderStatus === 'cancelled') {
      return res.status(400).json({ message: 'Đơn hàng đã hủy và không thể chỉnh sửa.' });
    }

    const oldStatus = order.orderStatus;
    order.orderStatus = req.body.status;

    if (req.body.status === 'completed' && oldStatus !== 'completed') {
      order.paymentStatus = 'paid';
    }

    const updatedOrder = await order.save();

    if (oldStatus !== updatedOrder.orderStatus && (oldStatus === 'completed' || updatedOrder.orderStatus === 'completed')) {
      await syncUserLoyaltyStats(order.user);
    }

    const io = req.app.get('io');
    emitOrderUpdated(io, updatedOrder);

    return res.json(updatedOrder);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateOrderPaymentStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Đơn hàng không tồn tại.' });
    }
    const { paymentStatus } = req.body;
    if (!['unpaid', 'paid'].includes(paymentStatus)) {
      return res.status(400).json({ message: 'Trạng thái thanh toán không hợp lệ.' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Đơn hàng không tồn tại.' });
    }

    if (order.orderStatus === 'cancelled') {
      return res.status(400).json({ message: 'Không thể thay đổi thanh toán của đơn hàng đã hủy.' });
    }

    const prevPaymentStatus = order.paymentStatus;
    order.paymentStatus = paymentStatus;

    if (paymentStatus === 'paid' && order.orderStatus === 'pending') {
      order.orderStatus = 'confirmed';
    }

    const updatedOrder = await order.save();

    if (prevPaymentStatus !== updatedOrder.paymentStatus && updatedOrder.orderStatus === 'completed') {
      await syncUserLoyaltyStats(order.user);
    }

    const io = req.app.get('io');
    emitOrderUpdated(io, updatedOrder);

    return res.json(updatedOrder);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getAdminUsers = async (req, res) => {
  try {
    const adminEmails = getAdminEmails();
    const users = await User.find({
      email: { $nin: adminEmails },
      role: { $ne: 'admin' },
    })
      .select('-password')
      .sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateUserBlockStatus = async (req, res) => {
  try {
    if (typeof req.body.isBlocked !== 'boolean') {
      return res.status(400).json({ message: 'Trạng thái khóa tài khoản không hợp lệ.' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản.' });
    }

    if (user.role === 'admin' || isAdminEmail(user.email)) {
      return res.status(400).json({ message: 'Không thể khóa tài khoản quản trị viên.' });
    }

    user.isBlocked = req.body.isBlocked;
    const updatedUser = await user.save();

    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role,
      tier: updatedUser.tier,
      totalSpent: updatedUser.totalSpent,
      isBlocked: updatedUser.isBlocked,
      createdAt: updatedUser.createdAt,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateUserInfo = async (req, res) => {
  try {
    const { name, phone, address } = req.body;

    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ message: 'Tên người dùng phải có ít nhất 2 ký tự.' });
    }

    if (phone && !/^[0-9]{10,11}$/.test(String(phone).trim())) {
      return res.status(400).json({ message: 'Số điện thoại không hợp lệ (10-11 số).' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản.' });
    }

    if (user.role === 'admin' || isAdminEmail(user.email)) {
      return res.status(400).json({ message: 'Không thể chỉnh sửa tài khoản quản trị viên.' });
    }

    user.name = String(name).trim();
    if (phone !== undefined) user.phone = String(phone).trim();
    if (address !== undefined) user.address = String(address).trim();

    const updatedUser = await user.save();

    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      phone: updatedUser.phone,
      address: updatedUser.address,
      role: updatedUser.role,
      tier: updatedUser.tier,
      totalSpent: updatedUser.totalSpent,
      isBlocked: updatedUser.isBlocked,
      createdAt: updatedUser.createdAt,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAdminFoods = async (req, res) => {
  try {
    const foods = await Food.find({}).populate('category', 'name slug').sort({ createdAt: -1 }).lean();
    res.json(foods);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ type: 'REVIEW' })
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .lean();
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const markNotificationAsRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (notification) {
      notification.isRead = true;
      const updatedNotification = await notification.save();

      const io = req.app.get('io');
      emitAdminNotification(io, 'notificationRead', updatedNotification._id);

      res.json(updatedNotification);
    } else {
      res.status(404).json({ message: 'Không tìm thấy thông báo' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (notification) {
      await notification.deleteOne();
      res.json({ message: 'Đã xóa thông báo thành công' });
    } else {
      res.status(404).json({ message: 'Không tìm thấy thông báo' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const clearAllNotifications = async (req, res) => {
  try {
    const result = await Notification.deleteMany({});
    res.json({ message: `Đã xóa toàn bộ ${result.deletedCount} thông báo` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

