import mongoose from 'mongoose';
import Food from '../models/Food.js';
import Category from '../models/Category.js';
import Review from '../models/Review.js';
import Order from '../models/Order.js';
import Notification from '../models/Notification.js';
import { escapeRegex, isValidMediaUrl } from '../utils/securityHelpers.js';
import { emitAdminNotification } from '../utils/socketEmitter.js';
import { invalidateMenuCache } from './aiController.js';

const recalculateFoodRating = async (foodId) => {
  const objectId = new mongoose.Types.ObjectId(foodId);
  const [stats] = await Review.aggregate([
    { $match: { food: objectId } },
    {
      $group: {
        _id: null,
        ratingCount: { $sum: 1 },
        ratingAverage: { $avg: '$rating' },
      },
    },
  ]);

  return {
    ratingCount: stats?.ratingCount || 0,
    ratingAverage: stats?.ratingAverage || 0,
  };
};

const isValidRating = (rating) => {
  const numericRating = Number(rating);
  return Number.isInteger(numericRating) && numericRating >= 1 && numericRating <= 5;
};

export const getFoods = async (req, res) => {
  try {
    const rawKeyword = String(req.query.keyword || '').trim();
    const keyword = rawKeyword
      ? { name: { $regex: escapeRegex(rawKeyword), $options: 'i' } }
      : {};

    let categoryFilter = {};
    if (req.query.category) {
      const rawCategory = String(req.query.category).trim();
      if (mongoose.Types.ObjectId.isValid(rawCategory) && /^[0-9a-fA-F]{24}$/.test(rawCategory)) {
        categoryFilter = { category: rawCategory };
      } else {
        const slugPattern = rawCategory.toLowerCase().replace(/\s+/g, '-');
        const matchedCategory = await Category.findOne({
          $or: [
            { slug: rawCategory },
            { slug: slugPattern },
            { name: { $regex: `^${escapeRegex(rawCategory)}$`, $options: 'i' } },
          ],
        }).select('_id').lean();

        if (matchedCategory) {
          categoryFilter = { category: matchedCategory._id };
        } else {
          return res.json([]);
        }
      }
    }

    const filters = { ...keyword, ...categoryFilter };
    const query = Food.find(filters).populate('category', 'name slug').lean();

    if (req.query.limit) {
      const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
      const page = Math.max(Number(req.query.page) || 1, 1);
      const [total, foods] = await Promise.all([
        Food.countDocuments(filters),
        query.limit(limit).skip(limit * (page - 1)),
      ]);
      res.set('X-Total-Count', String(total));
      res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=30');
      return res.json(foods);
    }

    const foods = await query;

    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=30');
    return res.json(foods);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getFoodById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Food not found' });
    }
    const food = await Food.findById(req.params.id).populate('category', 'name slug').lean();

    if (food) {
      return res.json(food);
    }
    return res.status(404).json({ message: 'Food not found' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getFoodBySlug = async (req, res) => {
  try {
    const food = await Food.findOne({ slug: req.params.slug }).populate('category', 'name slug').lean();

    if (food) {
      return res.json(food);
    }
    return res.status(404).json({ message: 'Food not found' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const createFoodReview = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Food not found' });
    }
    const { rating, comment, mediaUrls = [] } = req.body;
    const food = await Food.findById(req.params.id);

    if (food) {
      if (!isValidRating(rating)) {
        return res.status(400).json({ message: 'Danh gia phai la so nguyen tu 1 den 5.' });
      }

      const completedOrders = await Order.countDocuments({
        user: req.user._id,
        orderStatus: 'completed',
        'items.food': food._id
      });

      if (completedOrders === 0) {
        return res.status(400).json({ message: 'Bạn cần đặt mua và nhận món ăn này (Đơn hàng hoàn thành) trước khi đánh giá!' });
      }

      const userReviews = await Review.countDocuments({
        food: req.params.id,
        user: req.user._id,
      });

      if (userReviews >= completedOrders) {
        return res.status(400).json({ message: 'Bạn đã sử dụng hết lượt đánh giá cho món này. Hãy mua thêm để tiếp tục đánh giá nhé!' });
      }

      const validMediaUrls = Array.isArray(mediaUrls)
        ? mediaUrls
            .filter((m) => m && isValidMediaUrl(m.url))
            .map((m) => ({ url: m.url.trim(), type: m.type === 'video' ? 'video' : 'image' }))
            .slice(0, 5)
        : [];

      const review = await Review.create({
        name: req.user.name,
        rating: Number(rating),
        comment: comment || '',
        food: food._id,
        user: req.user._id,
        images: validMediaUrls,
      });

      const notification = await Notification.create({
        type: 'REVIEW',
        message: `Khách hàng ${req.user.name} đã đánh giá ${Number(rating)} sao cho món "${food.name}".`,
        food: food._id,
        user: req.user._id,
      });

      const io = req.app.get('io');
      if (io) {
        await notification.populate('user', 'name');
        emitAdminNotification(io, 'newNotification', notification);
      }

      const ratingSummary = await recalculateFoodRating(food._id);
      food.ratingCount = ratingSummary.ratingCount;
      food.ratingAverage = ratingSummary.ratingAverage;

      const updatedFood = await food.save();
      invalidateMenuCache();
      if (io) io.emit('foodUpdated', updatedFood);
      res.status(201).json({ message: 'Đã thêm đánh giá thành công', reviewId: review._id });
    } else {
      res.status(404).json({ message: 'Không tìm thấy món ăn' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateFoodReview = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id) || !mongoose.Types.ObjectId.isValid(req.params.reviewId)) {
      return res.status(404).json({ message: 'Không tìm thấy đánh giá' });
    }
    const { rating, comment, mediaUrls } = req.body;
    const review = await Review.findById(req.params.reviewId);

    if (!review) {
      return res.status(404).json({ message: 'Không tìm thấy đánh giá' });
    }

    if (review.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Không có quyền chỉnh sửa đánh giá này' });
    }

    if (review.food.toString() !== req.params.id) {
      return res.status(400).json({ message: 'Danh gia khong thuoc mon an nay.' });
    }

    if (rating !== undefined && !isValidRating(rating)) {
      return res.status(400).json({ message: 'Danh gia phai la so nguyen tu 1 den 5.' });
    }

    if (rating !== undefined) review.rating = Number(rating);
    if (comment !== undefined) review.comment = comment;
    if (mediaUrls !== undefined) {
      review.images = Array.isArray(mediaUrls)
        ? mediaUrls
            .filter((m) => m && isValidMediaUrl(m.url))
            .map((m) => ({ url: m.url.trim(), type: m.type === 'video' ? 'video' : 'image' }))
            .slice(0, 5)
        : [];
    }

    await review.save();

    const [ratingSummary, food] = await Promise.all([
      recalculateFoodRating(req.params.id),
      Food.findById(req.params.id),
    ]);
    if (food) {
      food.ratingCount = ratingSummary.ratingCount;
      food.ratingAverage = ratingSummary.ratingAverage;
      await food.save();
      invalidateMenuCache();
      const io = req.app.get('io');
      if (io) io.emit('foodUpdated', food);
    }

    res.json({ message: 'Đã cập nhật đánh giá', reviewId: review._id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const checkCanReview = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Food not found' });
    }
    const completedOrders = await Order.countDocuments({
      user: req.user._id,
      orderStatus: 'completed',
      'items.food': req.params.id
    });

    if (completedOrders === 0) {
      return res.json({ canReview: false, message: 'Bạn cần đặt mua và hoàn thành đơn hàng mới có thể đánh giá món ăn này.' });
    }

    const userReviews = await Review.countDocuments({
      food: req.params.id,
      user: req.user._id,
    });

    if (userReviews >= completedOrders) {
      return res.json({ canReview: false, message: 'Bạn đã sử dụng hết lượt đánh giá. Hãy mua thêm để tiếp tục đánh giá nhé!' });
    }

    res.json({ canReview: true, message: '' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getFoodReviews = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Food not found' });
    }
    const reviews = await Review.find({ food: req.params.id })
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .lean();
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const replyFoodReview = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id) || !mongoose.Types.ObjectId.isValid(req.params.reviewId)) {
      return res.status(404).json({ message: 'Không tìm thấy đánh giá' });
    }
    const { reply } = req.body;
    const review = await Review.findById(req.params.reviewId);

    if (review) {
      if (review.food.toString() !== req.params.id) {
        return res.status(400).json({ message: 'Danh gia khong thuoc mon an nay.' });
      }

      review.adminReply = reply;
      const updatedReview = await review.save();

      const io = req.app.get('io');
      if (io) io.emit('reviewReplied', updatedReview);

      res.json(updatedReview);
    } else {
      res.status(404).json({ message: 'Không tìm thấy đánh giá' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createFood = async (req, res) => {
  try {
    const {
      name,
      price,
      description,
      images,
      category,
      ingredients,
      nutrition,
      healthTags,
      suitableFor,
      warningFor,
      isAvailable,
      isVegetarian,
    } = req.body;

    if (!name || !category) {
      return res.status(400).json({ message: 'Ten mon an va danh muc la bat buoc.' });
    }

    const slugBase = name
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'mon-an';

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({ message: 'Gia mon an phai lon hon 0.' });
    }

    const food = new Food({
      name,
      slug: `${slugBase}-${Date.now()}`,
      price: numericPrice,
      description: description || 'Dang cap nhat mo ta mon an.',
      category,
      images: images?.length ? images : ['https://placehold.co/500x500/f97316/ffffff?text=FoodCare'],
      ingredients: ingredients || [],
      suitableFor: suitableFor || [],
      healthTags: healthTags || [],
      nutrition: nutrition || {},
      warningFor: warningFor || [],
      isAvailable: isAvailable ?? true,
      isVegetarian: isVegetarian ?? false,
    });

    const createdFood = await food.save();
    invalidateMenuCache();
    const io = req.app.get('io');
    if (io) io.emit('foodAdded', createdFood);
    res.status(201).json(createdFood);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateFood = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy món ăn' });
    }
    const {
      name,
      price,
      description,
      images,
      category,
      ingredients,
      nutrition,
      healthTags,
      suitableFor,
      warningFor,
      isAvailable,
      isVegetarian,
    } = req.body;
    const food = await Food.findById(req.params.id);

    if (food) {
      if (price !== undefined) {
        const numericPrice = Number(price);
        if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
          return res.status(400).json({ message: 'Gia mon an phai lon hon 0.' });
        }
        food.price = numericPrice;
      }

      food.name = name ?? food.name;
      food.description = description ?? food.description;
      food.images = images ?? food.images;
      food.category = category ?? food.category;
      food.ingredients = ingredients ?? food.ingredients;
      food.nutrition = nutrition ?? food.nutrition;
      food.healthTags = healthTags ?? food.healthTags;
      food.suitableFor = suitableFor ?? food.suitableFor;
      food.warningFor = warningFor ?? food.warningFor;
      food.isAvailable = isAvailable ?? food.isAvailable;
      food.isVegetarian = isVegetarian ?? food.isVegetarian;

      const updatedFood = await food.save();
      invalidateMenuCache();
      const io = req.app.get('io');
      if (io) io.emit('foodUpdated', updatedFood);
      res.json(updatedFood);
    } else {
      res.status(404).json({ message: 'Không tìm thấy món ăn' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteFood = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy món ăn' });
    }
    const food = await Food.findById(req.params.id);
    if (food) {
      food.isAvailable = false;
      const updatedFood = await food.save();
      invalidateMenuCache();
      const io = req.app.get('io');
      if (io) io.emit('foodUpdated', updatedFood);
      res.json({ message: 'Da an mon an khoi thuc don', food: updatedFood });
    } else {
      res.status(404).json({ message: 'Không tìm thấy món ăn' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

