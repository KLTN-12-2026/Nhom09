import Order from '../models/Order.js';
import User from '../models/User.js';

export const calculateLoyaltyTier = (totalSpent = 0) => {
  const spent = Number(totalSpent) || 0;
  if (spent >= 20000000) return 'Kim Cương';
  if (spent >= 5000000) return 'Vàng';
  return 'Thành viên';
};

export const getDiscountRateForTier = (tier) => {
  if (tier === 'Kim Cương') return 0.1;
  if (tier === 'Vàng') return 0.05;
  return 0;
};

export const syncUserLoyaltyStats = async (userId) => {
  if (!userId) return null;

  const user = await User.findById(userId);
  if (!user) return null;

  const [summary] = await Order.aggregate([
    {
      $match: {
        user: user._id,
        orderStatus: 'completed',
        paymentStatus: 'paid',
      },
    },
    {
      $group: {
        _id: null,
        totalSpent: { $sum: '$totalAmount' },
      },
    },
  ]);

  user.totalSpent = Math.max(0, Math.round(summary?.totalSpent || 0));
  user.tier = calculateLoyaltyTier(user.totalSpent);
  await user.save();
  return user;
};
