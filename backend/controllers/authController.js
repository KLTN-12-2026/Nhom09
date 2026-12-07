import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import { isAdminEmail } from '../utils/securityHelpers.js';

const SALT_ROUNDS = 10;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getGoogleClientId = () => (process.env.GOOGLE_CLIENT_ID || '').trim();
let cachedGoogleClient = null;
let cachedGoogleClientId = '';

const getGoogleClient = () => {
  const clientId = getGoogleClientId();
  if (!clientId) return null;
  if (!cachedGoogleClient || cachedGoogleClientId !== clientId) {
    cachedGoogleClient = new OAuth2Client(clientId);
    cachedGoogleClientId = clientId;
  }
  return cachedGoogleClient;
};

const getBodyValue = (body, key, fallback) =>
  Object.prototype.hasOwnProperty.call(body, key) ? body[key] : fallback;

const generateRandomSecret = () => crypto.randomBytes(24).toString('hex');

const verifyGoogleCredential = async (credential) => {
  const clientId = getGoogleClientId();
  const googleClient = getGoogleClient();

  if (!clientId || !googleClient) {
    const err = new Error('Google Sign-In chưa được cấu hình trên máy chủ.');
    err.statusCode = 503;
    throw err;
  }

  try {
    const ticket = await Promise.race([
      googleClient.verifyIdToken({
        idToken: credential,
        audience: clientId,
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('verifyIdToken timeout')), 4000)),
    ]);
    return ticket.getPayload();
  } catch (verifyError) {
    console.warn('googleClient.verifyIdToken lỗi/timeout, thử tokeninfo endpoint:', verifyError.message);

    const controller = new AbortController();
    const fetchTimeout = setTimeout(() => controller.abort(), 3000);
    try {
      const tokenInfoRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
        { signal: controller.signal },
      );
      if (!tokenInfoRes.ok) {
        throw new Error('Không thể xác thực Google token với Google API.');
      }
      return await tokenInfoRes.json();
    } finally {
      clearTimeout(fetchTimeout);
    }
  }
};

export const loginWithGoogle = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential || typeof credential !== 'string') {
      return res.status(400).json({ message: 'Không nhận được thông tin đăng nhập Google.' });
    }

    const clientId = getGoogleClientId();
    const payload = await verifyGoogleCredential(credential);

    const isEmailVerified =
      payload?.email_verified === true ||
      String(payload?.email_verified).toLowerCase() === 'true';
    const googleId = payload?.sub || payload?.user_id || payload?.id;

    if (!googleId || !payload?.email || !isEmailVerified) {
      return res.status(401).json({ message: 'Tài khoản Google chưa được xác minh hoặc thiếu thông tin.' });
    }

    if (payload.aud !== clientId && payload.azp !== clientId) {
      return res.status(401).json({ message: 'Mã xác thực Google không khớp với hệ thống.' });
    }

    const email = payload.email.toLowerCase().trim();
    let user = await User.findOne({ email });
    const expectedRole = (user?.role === 'admin' || isAdminEmail(email)) ? 'admin' : 'user';

    if (!user) {
      const salt = await bcrypt.genSalt(SALT_ROUNDS);
      user = await User.create({
        name: payload.name || email.split('@')[0],
        email,
        password: await bcrypt.hash(generateRandomSecret(), salt),
        googleId,
        avatar: payload.picture,
        role: expectedRole,
      });
    } else {
      if (user.isBlocked) {
        return res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa.' });
      }

      user.googleId = googleId;
      if (payload.picture && !user.avatar) {
        user.avatar = payload.picture;
      }
      user.role = expectedRole;
      await user.save();
    }

    const token = generateToken(res, user._id);
    return res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      healthProfile: user.healthProfile,
      totalSpent: user.totalSpent,
      tier: user.tier,
      token,
    });
  } catch (error) {
    console.error('Google login error:', error.message);
    return res.status(error.statusCode || 401).json({
      message: error.statusCode ? error.message : 'Xác thực Google thất bại.',
    });
  }
};

export const devSimulateGoogleLogin = async (req, res) => {
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_DEV_AUTH !== 'true') {
    return res.status(403).json({ message: 'Chức năng đăng nhập giả lập đã bị tắt trong môi trường production.' });
  }

  try {
    const email = String(req.body.email || 'user@foodcare.ai').toLowerCase().trim();
    if (!EMAIL_PATTERN.test(email)) {
      return res.status(400).json({ message: 'Email không hợp lệ.' });
    }

    const name = String(req.body.name || email.split('@')[0]).trim();
    const expectedRole = isAdminEmail(email) ? 'admin' : 'user';

    let user = await User.findOne({ email });
    if (!user) {
      const salt = await bcrypt.genSalt(SALT_ROUNDS);
      user = await User.create({
        name,
        email,
        password: await bcrypt.hash(generateRandomSecret(), salt),
        googleId: `google-dev-${Date.now()}`,
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
        role: expectedRole,
      });
    } else {
      if (user.isBlocked) {
        return res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa.' });
      }
      user.role = expectedRole;
      await user.save();
    }

    const token = generateToken(res, user._id);
    return res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      healthProfile: user.healthProfile,
      totalSpent: user.totalSpent,
      tier: user.tier,
      token,
      isSimulated: true,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const registerUser = async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const { phone, address } = req.body;

    if (!name || !EMAIL_PATTERN.test(email) || password.length < 6) {
      return res.status(400).json({
        message: 'Vui lòng nhập họ tên, email hợp lệ và mật khẩu tối thiểu 6 ký tự.',
      });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'Email đã được sử dụng.' });
    }

    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    const hashedPassword = await bcrypt.hash(password, salt);
    const role = isAdminEmail(email) ? 'admin' : 'user';

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      address,
      role,
    });

    const token = generateToken(res, user._id);
    return res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      phone: user.phone,
      address: user.address,
      healthProfile: user.healthProfile,
      totalSpent: user.totalSpent,
      tier: user.tier,
      token,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const loginUser = async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ email và mật khẩu.' });
    }

    const user = await User.findOne({ email });
    const isMatch = Boolean(user && user.password && (await bcrypt.compare(password, user.password)));

    if (!isMatch) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không chính xác.' });
    }

    if (user.isBlocked) {
      return res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa.' });
    }

    const expectedRole = (user.role === 'admin' || isAdminEmail(user.email)) ? 'admin' : 'user';
    if (user.role !== expectedRole) {
      user.role = expectedRole;
      await user.save();
    }

    const token = generateToken(res, user._id);
    return res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      phone: user.phone,
      address: user.address,
      healthProfile: user.healthProfile,
      totalSpent: user.totalSpent,
      tier: user.tier,
      token,
    });
  } catch (error) {
    console.error('Lỗi đăng nhập:', error);
    return res.status(500).json({ message: 'Lỗi hệ thống khi đăng nhập.' });
  }
};

export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password').populate('favoriteFoods');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    const expectedRole = (user.role === 'admin' || isAdminEmail(user.email)) ? 'admin' : 'user';
    if (user.role !== expectedRole) {
      user.role = expectedRole;
      await user.save();
    }
    return res.json(user);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.name = getBodyValue(req.body, 'name', user.name);
    user.phone = getBodyValue(req.body, 'phone', user.phone);
    user.address = getBodyValue(req.body, 'address', user.address);
    user.avatar = getBodyValue(req.body, 'avatar', user.avatar);

    const updatedUser = await user.save();

    return res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role,
      avatar: updatedUser.avatar,
      phone: updatedUser.phone,
      address: updatedUser.address,
      healthProfile: updatedUser.healthProfile,
      totalSpent: updatedUser.totalSpent,
      tier: updatedUser.tier,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Vui lòng nhập mật khẩu hiện tại và mật khẩu mới.' });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.password) {
      return res.status(400).json({ message: 'Tài khoản đăng nhập qua Google không thể đổi mật khẩu theo cách này.' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Mật khẩu hiện tại không đúng.' });
    }

    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    return res.json({ message: 'Đã thay đổi mật khẩu thành công.' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getFavorites = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('favoriteFoods');
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json(user.favoriteFoods);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const addFavorite = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const foodId = req.params.foodId;
    const index = user.favoriteFoods.findIndex((id) => id.toString() === foodId);

    if (index !== -1) {
      return res.status(400).json({ message: 'Món ăn đã tồn tại trong danh sách yêu thích', isFavorited: true });
    }

    user.favoriteFoods.push(foodId);
    await user.save();

    return res.json({ message: 'Thêm vào danh sách yêu thích thành công', isFavorited: true, favoriteFoods: user.favoriteFoods });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const removeFavorite = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const foodId = req.params.foodId;
    const index = user.favoriteFoods.findIndex((id) => id.toString() === foodId);

    if (index !== -1) {
      user.favoriteFoods.splice(index, 1);
      await user.save();
    }

    return res.json({ message: 'Đã xóa khỏi danh sách yêu thích', isFavorited: false, favoriteFoods: user.favoriteFoods });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateHealthProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.healthProfile = {
      age: getBodyValue(req.body, 'age', user.healthProfile?.age),
      gender: getBodyValue(req.body, 'gender', user.healthProfile?.gender),
      height: getBodyValue(req.body, 'height', user.healthProfile?.height),
      weight: getBodyValue(req.body, 'weight', user.healthProfile?.weight),
      conditions: getBodyValue(req.body, 'conditions', user.healthProfile?.conditions),
      allergies: getBodyValue(req.body, 'allergies', user.healthProfile?.allergies),
      goal: getBodyValue(req.body, 'goal', user.healthProfile?.goal),
      dietType: getBodyValue(req.body, 'dietType', user.healthProfile?.dietType),
      activityLevel: getBodyValue(req.body, 'activityLevel', user.healthProfile?.activityLevel),
    };

    const updatedUser = await user.save();
    return res.json(updatedUser.healthProfile);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
