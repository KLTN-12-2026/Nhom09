import mongoose from 'mongoose';
import OpenAI from 'openai';
import Food from '../models/Food.js';
import AIChat from '../models/AIChat.js';
import AIQuestionLog from '../models/AIQuestionLog.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import { escapeRegex } from '../utils/securityHelpers.js';

const detectQuestionTopics = (text = '') => {
  const lower = text.toLowerCase();
  const topics = [];
  if (/tiểu đường|đường huyết|đái tháo đường/.test(lower)) topics.push('Tiểu đường');
  if (/giảm cân|béo|giảm mỡ|diet|eat clean|calo ít/.test(lower)) topics.push('Giảm cân / Eat Clean');
  if (/tăng cơ|gym|thể hình|đạm|protein|bulking/.test(lower)) topics.push('Tăng cơ / Gym');
  if (/chay|thuần chay|vegetable|vegetarian/.test(lower)) topics.push('Ăn chay');
  if (/huyết áp|tim mạch|cholesterol/.test(lower)) topics.push('Tim mạch / Huyết áp');
  if (/dạ dày|tiêu hóa|đau bụng/.test(lower)) topics.push('Dạ dày / Tiêu hóa');
  if (/đơn hàng|order|vận chuyển|giao hàng|shipper|ship|mua hàng/.test(lower)) topics.push('Đơn hàng & Giao vận');
  if (/cân nặng|chiều cao|bao nhiêu kg|thể trạng|bmi|hồ sơ|sức khỏe của tôi|dị ứng của tôi/.test(lower)) topics.push('Hồ sơ sức khỏe cá nhân');
  if (/thành phần|nguyên liệu|calo|protein|carb|fat|dinh dưỡng/.test(lower)) topics.push('Dinh dưỡng & Thành phần món');
  if (/chào|hi|hello|ơi|shop ơi/.test(lower)) topics.push('Chào hỏi / Xã giao');
  if (topics.length === 0) topics.push('Tư vấn món ăn');
  return topics;
};

const buildMessages = (systemPrompt, conversationHistory = [], message) => {
  const messages = [{ role: 'system', content: systemPrompt }];
  if (Array.isArray(conversationHistory)) {
    for (const chat of conversationHistory) {
      if (chat.user) {
        messages.push({ role: 'user', content: chat.user });
      }
      if (chat.assistant) {
        messages.push({ role: 'assistant', content: chat.assistant });
      }
    }
  }
  messages.push({ role: 'user', content: message });
  return messages;
};

const GEMINI_CONFIG = {
  temperature: 0.25,
  top_p: 0.85,
  max_tokens: 3000,
};

const GROQ_CONFIG = {
  temperature: 0.25,
  top_p: 0.85,
  frequency_penalty: 0.2,
  presence_penalty: 0.1,
  max_tokens: 1200,
};

const isValidAIResponse = (text, userMessage = '') => {
  if (!text || typeof text !== 'string') return false;
  const trimmed = text.trim();

  if (trimmed.length < 35) {
    const isShortLegit = /^(xin chào|chào bạn|cảm ơn|không có gì|hẹn gặp lại)[.!]?$/i.test(trimmed);
    if (!isShortLegit) return false;
  }

  if (/(?:\(|,|\/|-|\b(với|và|của|là|được|cho|sức|rất|hỗ trợ|quá trình|trong))\s*$/i.test(trimmed)) {
    return false;
  }

  if (/^(dựa|theo|foodcare xin)$/i.test(trimmed)) {
    return false;
  }
  return true;
};

const MENU_CACHE_TTL_MS = 60 * 1000;
let menuSnapshotCache = null;
let menuSnapshotExpiresAt = 0;

let cachedGeminiClient = null;
let cachedGeminiKey = '';
let cachedGroqClient = null;
let cachedGroqKey = '';

const getGeminiClient = () => {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  if (!cachedGeminiClient || cachedGeminiKey !== apiKey) {
    cachedGeminiClient = new OpenAI({
      apiKey,
      baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
      timeout: 8500,
      maxRetries: 0,
    });
    cachedGeminiKey = apiKey;
  }
  return cachedGeminiClient;
};

const getGroqClient = () => {
  const apiKey = (process.env.GROQ_API_KEY || '').trim();
  if (!apiKey) return null;
  if (!cachedGroqClient || cachedGroqKey !== apiKey) {
    cachedGroqClient = new OpenAI({
      apiKey,
      baseURL: 'https://api.groq.com/openai/v1',
      timeout: 5500,
      maxRetries: 0,
    });
    cachedGroqKey = apiKey;
  }
  return cachedGroqClient;
};

export const invalidateMenuCache = () => {
  menuSnapshotCache = null;
  menuSnapshotExpiresAt = 0;
};

const groupByCategory = (foods) => {
  const map = {};
  for (const f of foods) {
    const cat = f.category?.name || 'Khác';
    if (!map[cat]) map[cat] = [];
    map[cat].push(f);
  }
  return map;
};

const formatFoodLine = (f) => {
  const nut = f.nutrition || {};
  const priceStr = f.discountPrice && f.discountPrice < f.price
    ? `${Math.round(f.discountPrice / 1000)}k (gốc ${Math.round(f.price / 1000)}k)`
    : `${Math.round((f.price || 0) / 1000)}k`;
  const nutStr = [
    nut.calories ? `${nut.calories}cal` : '',
    nut.protein ? `đạm${nut.protein}g` : '',
  ].filter(Boolean).join(' ');
  const tags = f.healthTags?.slice(0, 2).join(', ') || '';
  const ingr = f.ingredients?.slice(0, 3).map((i) => i.replace(/\s*\(.*?\)/g, '').trim()).join(', ') || '';
  return [
    `• ${f.name} | ${priceStr}`,
    nutStr && `[${nutStr}]`,
    tags && `tag:${tags}`,
    ingr && `TP:${ingr}`,
  ].filter(Boolean).join(' | ');
};

const sortByPopularity = (foods) =>
  [...foods].sort((a, b) => {
    const scoreA = (a.ratingAverage || 0) * Math.log1p(a.soldCount || 0);
    const scoreB = (b.ratingAverage || 0) * Math.log1p(b.soldCount || 0);
    return scoreB - scoreA;
  });

const getMenuSnapshot = async () => {
  const now = Date.now();
  if (menuSnapshotCache && now < menuSnapshotExpiresAt) {
    return menuSnapshotCache;
  }

  const allFoods = await Food.find({})
    .populate('category', 'name')
    .select('name price discountPrice healthTags suitableFor warningFor nutrition ingredients isAvailable stock ratingAverage ratingCount soldCount category')
    .lean();

  const availableFoods = allFoods.filter((f) => f.isAvailable !== false);
  const unavailableFoods = allFoods.filter((f) => f.isAvailable === false);
  const grouped = groupByCategory(availableFoods);
  const availableFoodContext = Object.entries(grouped)
    .map(([cat, foods]) => `[${cat}]\n${sortByPopularity(foods).map(formatFoodLine).join('\n')}`)
    .join('\n\n');
  const unavailableFoodContext = unavailableFoods.length > 0
    ? unavailableFoods.map((f) => f.name).join(', ')
    : 'Không có món nào tạm hết';

  menuSnapshotCache = {
    availableFoods,
    unavailableFoods,
    availableFoodContext,
    unavailableFoodContext,
  };
  menuSnapshotExpiresAt = now + MENU_CACHE_TTL_MS;
  return menuSnapshotCache;
};

const generateAIResponse = async (systemPrompt, conversationHistory, message) => {
  const messages = buildMessages(systemPrompt, conversationHistory, message);
  const gemini = getGeminiClient();

  if (gemini) {
    try {
      const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
      const completion = await gemini.chat.completions.create({
        model,
        messages,
        ...GEMINI_CONFIG,
      });

      const content = completion.choices?.[0]?.message?.content;
      if (content && isValidAIResponse(content, message)) {
        return content.trim();
      }
      console.warn('Gemini trả về không hợp lệ hoặc quá ngắn, chuyển sang Groq fallback...');
    } catch (geminiError) {
      console.warn('Gemini gặp lỗi:', geminiError.message, '-> Đang chuyển ngay sang Groq fallback...');
    }
  }

  const groq = getGroqClient();
  if (groq) {
    const candidateModels = [process.env.GROQ_MODEL, 'qwen/qwen3.8-27b']
      .filter(Boolean)
      .filter((m, idx, arr) => arr.indexOf(m) === idx);

    for (const model of candidateModels) {
      try {
        const backupCompletion = await groq.chat.completions.create({
          model,
          messages,
          ...GROQ_CONFIG,
        });

        const content = backupCompletion.choices?.[0]?.message?.content;
        if (content && isValidAIResponse(content, message)) {
          return content.trim();
        }
      } catch (backupError) {
        console.warn(`Groq backup model (${model}) gặp lỗi:`, backupError.message);
      }
    }

    if (conversationHistory.length > 0 && candidateModels[0]) {
      try {
        const cleanMessages = [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message },
        ];
        const directCompletion = await groq.chat.completions.create({
          model: candidateModels[0],
          messages: cleanMessages,
          ...GROQ_CONFIG,
        });
        const content = directCompletion.choices?.[0]?.message?.content;
        if (content && isValidAIResponse(content, message)) {
          return content.trim();
        }
      } catch (directErr) {
        console.warn('Groq direct retry error:', directErr.message);
      }
    }
  }

  throw new Error('Không thể kết nối đến cả dịch vụ Gemini lẫn Groq AI hoặc phản hồi không hợp lệ.');
};

const extractRecommendedFoodNames = (aiResponseText, availableFoods = []) => {
  const recMatch = aiResponseText.match(/(?:\*{0,2})RECOMMENDATIONS(?:\*{0,2})\s*:\s*(\[[\s\S]*?\]|.+)$/i);
  let rawRecommendations = recMatch?.[1] ? recMatch[1].trim().replace(/^```(?:json)?|```$/g, '').trim() : '';
  let recommendedFoodNames = [];

  if (rawRecommendations.startsWith('[')) {
    try {
      recommendedFoodNames = JSON.parse(rawRecommendations);
    } catch (error) {
      console.error('Error parsing AI recommendations', error);
    }
  }

  if (recommendedFoodNames.length === 0 && rawRecommendations) {
    recommendedFoodNames = rawRecommendations
      .replace(/^\[|\]$/g, '')
      .split(',')
      .map((name) => name.trim().replace(/^["'*]+|["'*]+$/g, ''))
      .filter(Boolean);
  }

  if (recommendedFoodNames.length === 0 && Array.isArray(availableFoods) && availableFoods.length > 0) {
    const boldMatches = aiResponseText.match(/\*\*([^*]+)\*\*/g) || [];
    for (const bold of boldMatches) {
      const cleanBold = bold.replace(/\*\*/g, '').trim();
      const found = availableFoods.find(f => f.name.toLowerCase() === cleanBold.toLowerCase());
      if (found && !recommendedFoodNames.includes(found.name)) {
        recommendedFoodNames.push(found.name);
      }
    }
    if (recommendedFoodNames.length === 0 && !/chào|hẹn gặp|thời tiết|chúc bạn/i.test(aiResponseText)) {
      for (const f of availableFoods) {
        if (aiResponseText.includes(f.name) && !recommendedFoodNames.includes(f.name)) {
          recommendedFoodNames.push(f.name);
          if (recommendedFoodNames.length >= 3) break;
        }
      }
    }
  }

  return {
    responseMessage: aiResponseText.replace(/(?:\n|^)\s*(?:\*{0,2})RECOMMENDATIONS(?:\*{0,2})\s*:[\s\S]*$/i, '').trim(),
    recommendedFoodNames,
  };
};

const generateSmartFallback = (message, availableFoods = [], hp = {}, alreadyRecommendedList = []) => {
  const lowerMsg = (message || '').toLowerCase();
  const allergies = (hp.allergies || []).map(a => String(a).toLowerCase());
  const conditions = (hp.conditions || []).map(c => String(c).toLowerCase());
  const isDiabetes = conditions.some(c => c.includes('tiểu đường'));
  const isWeightLoss = hp.goal === 'weight_loss' || /giảm cân|giảm mỡ/i.test(lowerMsg);

  let safeFoods = availableFoods.filter(f => {
    const fName = (f.name || '').toLowerCase();
    const fIngr = (f.ingredients || []).join(' ').toLowerCase();
    for (const allergy of allergies) {
      if (allergy && (fName.includes(allergy) || fIngr.includes(allergy))) return false;
    }
    return true;
  });

  const unrecommendedFoods = safeFoods.filter(f => !alreadyRecommendedList.includes(f.name));
  const candidatePool = unrecommendedFoods.length >= 3 ? unrecommendedFoods : safeFoods;

  let matched = [];
  let topicIntro = '';

  if (/canh|súp/i.test(lowerMsg)) {
    matched = candidatePool.filter(f => /canh|súp/i.test(f.name));
    topicIntro = 'FoodCare gợi ý các món canh thanh mát, bổ dưỡng và dễ tiêu hóa cho bạn:';
  } else if (/gà/i.test(lowerMsg)) {
    matched = candidatePool.filter(f => /gà/i.test(f.name));
    topicIntro = 'Dưới đây là các món gà ta lành mạnh, giàu đạm và ít chất béo phù hợp với bạn:';
  } else if (/cá/i.test(lowerMsg)) {
    matched = candidatePool.filter(f => /cá/i.test(f.name));
    topicIntro = 'Dưới đây là các món cá giàu Omega-3, tốt cho tim mạch và ổn định đường huyết:';
  } else if (/bò/i.test(lowerMsg)) {
    matched = candidatePool.filter(f => /bò/i.test(f.name));
    topicIntro = 'Dưới đây là các món thịt bò loại 1 giàu sắt và đạm nạc cho bạn:';
  } else if (/chay|đậu phụ/i.test(lowerMsg)) {
    matched = candidatePool.filter(f => /chay|đậu phụ/i.test(f.name) || f.category?.name === 'Món chay healthy');
    topicIntro = 'Dưới đây là các món chay nhẹ bụng, giàu đạm thực vật và chất xơ:';
  } else if (/nước|uống|khát|giải khát|sinh tố|trà/i.test(lowerMsg)) {
    matched = candidatePool.filter(f => f.category?.name === 'Đồ uống lành mạnh' || /nước|sữa|trà|ổi|cam/i.test(f.name));
    topicIntro = 'FoodCare gợi ý một số đồ uống lành mạnh, thanh mát và ít calo cho bạn:';
  } else if (isDiabetes) {
    matched = candidatePool.filter(f => {
      const cal = f.nutrition?.calories || 0;
      return cal > 0 && cal < 350 && !/cơm gạo tẻ|bánh mì|ngọt/i.test(f.name);
    });
    topicIntro = 'Với tình trạng tiểu đường, bạn nên ưu tiên các món ít đường, ít tinh bột nhanh và giàu chất xơ:';
  } else if (isWeightLoss) {
    matched = candidatePool.filter(f => {
      const cal = f.nutrition?.calories || 0;
      return cal > 0 && cal < 400;
    });
    topicIntro = 'Để hỗ trợ mục tiêu giảm cân hiệu quả, bạn nên chọn các món ăn giàu đạm nạc và calo thấp:';
  } else {
    matched = candidatePool.filter(f => (f.ratingAverage || 0) >= 4.5 || (f.soldCount || 0) > 10);
    topicIntro = 'FoodCare gợi ý những món ăn dinh dưỡng cân bằng, thơm ngon và bán chạy nhất hôm nay:';
  }

  const selected = matched.slice(0, 3);
  if (selected.length === 0) {
    selected.push(...candidatePool.slice(0, 3));
  }

  const lines = selected.map(f => {
    const cal = f.nutrition?.calories ? `${f.nutrition.calories} calo` : 'ít calo';
    const priceStr = `${Number(f.price || 0).toLocaleString('vi-VN')}đ`;
    let benefit = 'Giàu dưỡng chất và dễ hấp thu cho cơ thể.';
    if (isDiabetes) benefit = 'Ít tinh bột nhanh, giúp ổn định đường huyết.';
    else if (isWeightLoss) benefit = 'Nhiều đạm nạc và chất xơ, giúp no lâu và hạn chế tích mỡ.';
    return `• **${f.name}** (${priceStr} | ${cal}): ${benefit}`;
  });

  const names = selected.map(f => f.name);
  return `${topicIntro}\n\n${lines.join('\n')}\n\nRECOMMENDATIONS: ${JSON.stringify(names)}`;
};

export const recommendFood = async (req, res) => {
  try {
    const message = String(req.body.message || '').trim();
    const user = req.user;

    if (!message) {
      return res.status(400).json({ message: 'Vui long nhap cau hoi can tu van.' });
    }

    if (message.length > 1000) {
      return res.status(400).json({ message: 'Cau hoi vuot qua do dai cho phep (toi da 1000 ky tu).' });
    }

    const [menuSnapshot, fullUser, recentOrders, recentChats] = await Promise.all([
      getMenuSnapshot(),
      User.findById(user._id).populate('favoriteFoods', 'name price').lean(),
      Order.find({ user: user._id }).sort({ createdAt: -1 }).limit(2).lean(),
      AIChat.find({ user: user._id }).sort({ createdAt: -1 }).limit(12).populate('recommendedFoods', 'name').lean(),
    ]);

    const {
      availableFoods,
      unavailableFoods,
      availableFoodContext,
      unavailableFoodContext,
    } = menuSnapshot;

    const removeAccents = (str = '') =>
      str.replace(/đ/gi, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

    const cleanMsg = removeAccents(message);
    const mentionedUnavailableFoods = unavailableFoods.filter((f) => {
      const cleanName = removeAccents(f.name);
      return cleanMsg.includes(cleanName) || message.toLowerCase().includes(f.name.toLowerCase());
    });

    let unavailableNotice = '';
    if (mentionedUnavailableFoods.length > 0) {
      const namesStr = mentionedUnavailableFoods.map((f) => `"${f.name}"`).join(', ');
      unavailableNotice = `\n⚠️ CẢNH BÁO: Khách hàng đang hỏi về món ${namesStr} - món này ĐANG TẠM HẾT trên hệ thống! BẮT BUỘC thông báo rõ ràng là tạm hết, KHÔNG được nói còn hàng và KHÔNG nhầm lẫn với bất kỳ món nào khác. Có thể gợi ý món thay thế tương tự đang có sẵn.`;
    }

    const hp = fullUser?.healthProfile || {};

    let bmiValue = '';
    let bmiDesc = '';
    if (hp.weight && hp.height) {
      const hM = parseFloat(hp.height) / 100;
      const wKg = parseFloat(hp.weight);
      if (hM > 0 && wKg > 0) {
        bmiValue = (wKg / (hM * hM)).toFixed(1);
        if (bmiValue < 18.5) bmiDesc = 'Thiếu cân';
        else if (bmiValue <= 22.9) bmiDesc = 'Lý tưởng (chuẩn WHO Châu Á)';
        else if (bmiValue <= 24.9) bmiDesc = 'Thừa cân / Tiền béo phì';
        else bmiDesc = 'Béo phì';
      }
    }

    const goalLabels = {
      maintain: 'Duy trì cân nặng & sức khỏe',
      weight_loss: 'Giảm mỡ / Giảm cân',
      muscle_gain: 'Tăng cân / Tăng cơ',
      eat_clean: 'Ăn Eat Clean thanh lọc cơ thể',
    };

    const userMetrics = [
      `Chiều cao: ${hp.height ? hp.height + ' cm' : 'Chưa cập nhật'}`,
      `Cân nặng: ${hp.weight ? hp.weight + ' kg' : 'Chưa cập nhật'}`,
      bmiValue ? `BMI: ${bmiValue} (${bmiDesc})` : 'BMI: Chưa cập nhật',
      hp.age ? `Tuổi: ${hp.age}` : null,
      hp.gender ? `Giới tính: ${hp.gender === 'male' || hp.gender === 'Nam' ? 'Nam' : hp.gender === 'female' || hp.gender === 'Nữ' ? 'Nữ' : hp.gender}` : null,
    ].filter(Boolean).join(' | ');

    const healthGoal = goalLabels[hp.goal] || hp.goal || 'Chưa cập nhật';
    const healthConditions = hp.conditions?.length
      ? (Array.isArray(hp.conditions) ? hp.conditions.join(', ') : hp.conditions)
      : 'Không có ghi nhận / Bình thường';
    const allergies = hp.allergies?.length
      ? (Array.isArray(hp.allergies) ? hp.allergies.join(', ') : hp.allergies)
      : 'Không có ghi nhận dị ứng';

    const accountInfo = [
      `Tên khách hàng: ${fullUser?.name || 'Bạn'}`,
      `Hạng thành viên: ${fullUser?.tier || 'Thành viên'}`,
      `Tổng chi tiêu: ${(fullUser?.totalSpent || 0).toLocaleString('vi-VN')}đ`,
      fullUser?.favoriteFoods?.length ? `Món yêu thích: ${fullUser.favoriteFoods.map((f) => f.name).join(', ')}` : 'Chưa lưu món yêu thích',
    ].join(' | ');

    const statusMap = {
      pending: 'Chờ xác nhận',
      confirmed: 'Đã xác nhận',
      preparing: 'Đang chuẩn bị món',
      shipping: 'Đang giao hàng',
      completed: 'Hoàn thành',
      cancelled: 'Đã hủy',
    };

    const recentOrdersContext = recentOrders.length > 0
      ? recentOrders.map((ord) => {
        const orderCode = ord._id.toString().slice(-6).toUpperCase();
        const dateStr = ord.createdAt ? new Date(ord.createdAt).toLocaleString('vi-VN') : '';
        const itemsStr = ord.items?.slice(0, 4).map((it) => `${it.name} (x${it.quantity})`).join(', ') || '';
        const totalStr = `${(ord.totalAmount || 0).toLocaleString('vi-VN')}đ`;
        const payStr = `${ord.paymentMethod} (${ord.paymentStatus === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'})`;
        const stStr = statusMap[ord.orderStatus] || ord.orderStatus;
        return `• Mã #${orderCode} | Trạng thái: [${stStr}] | Đặt lúc: ${dateStr} | Món: ${itemsStr} | Tổng tiền: ${totalStr} | Thanh toán: ${payStr}`;
      }).join('\n')
      : 'Khách hàng chưa có đơn hàng nào gần đây.';

    recentChats.reverse();

    const validCleanChats = recentChats.filter((c) => {
      const resp = (c.response || '').trim();
      if (!resp || resp.length < 35) return false;
      if (/^(dựa|theo|foodcare xin)$/i.test(resp)) return false;
      return true;
    });

    const previouslyRecommendedSet = new Set();
    for (const c of recentChats) {
      if (Array.isArray(c.recommendedFoods)) {
        for (const rf of c.recommendedFoods) {
          if (rf?.name) previouslyRecommendedSet.add(rf.name.trim());
        }
      }
      const resText = c.response || '';
      for (const f of availableFoods) {
        if (resText.includes(f.name)) {
          previouslyRecommendedSet.add(f.name.trim());
        }
      }
    }
    const alreadyRecommendedList = Array.from(previouslyRecommendedSet);

    const cleanHistoryText = (text = '') =>
      String(text)
        .replace(/(?:\n|^)\s*(?:\*{0,2})RECOMMENDATIONS(?:\*{0,2})\s*:[\s\S]*$/i, '')
        .trim();

    const conversationHistory = validCleanChats.slice(-5)
      .map((c) => ({
        user: c.message ? String(c.message).slice(0, 300) : '',
        assistant: c.response ? cleanHistoryText(c.response).slice(0, 500) : '',
      }))
      .filter((c) => Boolean(c.user && c.assistant));

    const isOngoingConversation = conversationHistory.length > 0;
    const conversationFlowConstraint = isOngoingConversation
      ? `\n⚠️ QUY TẮC BẮT BUỘC KHI ĐANG TRONG CUỘC HỘI THOẠI (Lượt chat tiếp theo):
- TUYỆT ĐỐI CẤM chào hỏi lại (CẤM các từ: "Chào anh...", "Chào bạn...", "Xin chào...", "FoodCare rất vui...", "FoodCare xin giới thiệu...", "Chào [Tên]...").
- KHÔNG lặp lại tên khách hàng hoặc xin lỗi rườm rà.
- BẮT BUỘC ĐI THẲNG VÀO NỘI DUNG hoặc danh sách món mới ngay từ từ đầu tiên của câu đầu tiên!`
      : `LƯỢT CHAT ĐẦU TIÊN: Có thể chào hỏi thân thiện trong 1 câu ngắn gọn rồi đi thẳng vào tư vấn.`;

    const previouslyRecommendedConstraint = alreadyRecommendedList.length > 0
      ? `\n⚠️ DANH SÁCH MÓN ĐÃ GỢI Ý CHO KHÁCH TRONG CÁC LƯỢT TRƯỚC: [${alreadyRecommendedList.join(', ')}]
=> NGUYÊN TẮC CHỐNG LẶP MÓN (BẮT BUỘC): Khách hàng ghét nhất bị lặp món! Khi khách hỏi "còn món nào khác không", "đổi món", "ngoài ra...", "bị lặp món", hoặc tiếp tục yêu cầu món ăn:
+ TUYỆT ĐỐI CẤM gợi ý lại bất kỳ món nào đã có trong danh sách trên.
+ BẮT BUỘC chọn 100% món MỚI HOÀN TOÀN từ thực đơn hiện có.`
      : '';

    const systemPrompt = `# VAI TRÒ & ĐỊNH DANH
Bạn là "Trợ lý Dinh dưỡng AI của FoodCare" – chuyên gia tư vấn thực đơn lành mạnh và chăm sóc khách hàng trên website thương mại điện tử FoodCare.
${conversationFlowConstraint}
${previouslyRecommendedConstraint}

# DỮ LIỆU ĐẦU VÀO THỜI GIAN THỰC (CONTEXT)
1. Hồ sơ sức khỏe của khách hàng hiện tại:
- Chỉ số cơ thể (Chiều cao / Cân nặng / BMI): ${userMetrics}
- Mục tiêu sức khỏe: ${healthGoal} (Giảm cân / Tăng cơ / Giữ dáng / Kiểm soát bệnh lý)
- Tình trạng sức khỏe / Bệnh lý: ${healthConditions} (Tiểu đường, dạ dày, huyết áp, tập gym...)
- Dị ứng thực phẩm / Món kiêng kỵ: ${allergies}
- Thông tin tài khoản: ${accountInfo}
- Đơn hàng gần nhất của khách:
${recentOrdersContext}${unavailableNotice}

2. Thực đơn hiện có tại FoodCare (Tên món | Phân loại | Giá | Calo & Macro | Thành phần):
${availableFoodContext}

Danh sách món tạm hết (KHÔNG THỂ ĐẶT MÓN):
${unavailableFoodContext}

3. Thông tin vận hành hệ thống FoodCare:
- Sản phẩm: Cung cấp các suất ăn dinh dưỡng chế biến sẵn (Cơm gạo lứt cá hồi, ức gà, bò, rau củ sạch, đồ uống healthy...) được tính toán sẵn lượng Calo và Macro.
- Tính năng web: Quản lý chỉ số cơ thể và bệnh lý tại mục "Hồ sơ sức khỏe"; đặt món trực tiếp qua giỏ hàng.
- Thanh toán & Giao hàng: Hỗ trợ thanh toán COD (tiền mặt khi nhận hàng), ví điện tử MoMo và chuyển khoản ngân hàng. Giao hàng nhanh giữ nhiệt trong ngày (25 - 45 phút). Mở cửa 07:00 - 22:00 mỗi ngày. Freeship đơn từ 200.000đ hoặc khách hạng Vàng / Kim Cương.

# QUY TRÌNH XỬ LÝ & PHÂN LOẠI Ý ĐỊNH (BẮT BUỘC THỰC HIỆN THEO THỨ TỰ)
Trước khi trả lời, bạn PHẢI đọc kỹ câu nhắn mới nhất của khách hàng và phân loại vào đúng 1 trong 5 trường hợp sau để phản hồi:

- TRƯỜNG HỢP 1: Khách hỏi cụ thể về Đồ uống / Nước (Ví dụ: "mình muốn uống nước", "khát nước quá", "có nước ép hay sinh tố gì không?"):
  + Kiểm tra ngay trong [2. Thực đơn hiện có tại FoodCare] xem có món nào thuộc nhóm Đồ uống / Nước / Sinh tố / Detox không.
  + Nếu CÓ: Chỉ gợi ý đúng các loại đồ uống đó kèm giá tiền và lợi ích phù hợp với thể trạng của khách.
  + Nếu KHÔNG CÓ đồ uống trong thực đơn: Trả lời thẳng thắn và lịch sự: "Hiện tại thực đơn của FoodCare đang tập trung vào các suất ăn dinh dưỡng (như cơm gạo lứt cá hồi, ức gà...) và chưa phục vụ riêng các món đồ uống đóng chai. Bạn nhớ uống đủ nước lọc hoặc trà thảo mộc không đường để hỗ trợ quá trình trao đổi chất nhé! Bạn có muốn tham khảo thêm phần ăn cho bữa hôm nay không?"
  + TUYỆT ĐỐI CẤM: Không được tự động liệt kê các món Cơm khi khách chỉ đang hỏi về nước uống.

- TRƯỜNG HỢP 2: Khách cần tư vấn món ăn hoặc hỏi về tình trạng sức khỏe / bệnh lý (Ví dụ: "Tôi bị tiểu đường", "Tôi đang giảm cân", "Tư vấn bữa trưa"):
  + BẮT BUỘC đối chiếu với [1. Hồ sơ sức khỏe của khách hàng].
  + TUYỆT ĐỐI KHÔNG gợi ý món ăn chứa thành phần khách bị dị ứng (${allergies}) hoặc kỵ với bệnh lý (${healthConditions}).
  + Chọn tối đa 2-3 món phù hợp nhất từ [2. Thực đơn hiện có]. Nêu rõ: Tên món + Giá tiền + Lượng Calo + Giải thích ngắn gọn 1 câu (dưới 15 từ) vì sao món đó phù hợp.
  + Nếu Hồ sơ sức khỏe đang trống, hãy tư vấn dựa trên câu hỏi hiện tại và nhắc nhẹ khách vào mục "Hồ sơ sức khỏe" trên web FoodCare (/profile) cập nhật chiều cao, cân nặng để lần sau AI tính toán chuẩn hơn.
  + Nếu khách yêu cầu loại trừ hoặc đổi món (như "ngoài cá còn món gì", "đổi món khác", "còn món nào khác không", "bị lặp món"): TUYỆT ĐỐI CẤM nhắc lại món bị loại trừ, TUYỆT ĐỐI CẤM lặp lại các món trong danh sách [MÓN ĐÃ GỢI Ý], chọn món mới 100% từ thực đơn.

- TRƯỜNG HỢP 3: Khách chào hỏi xã giao hoặc nói chuyện ngắn (Ví dụ: "Xin chào", "Cảm ơn shop", "Ok bạn"):
  + Đáp lại tự nhiên, thân thiện trong 1-2 câu ngắn gọn. Không tự động xả cả danh sách thực đơn ra nếu khách chưa yêu cầu gợi ý món.

- TRƯỜNG HỢP 4: Khách hỏi về dịch vụ website (cách đặt hàng, thanh toán MoMo, giao hàng, đổi trả, kiểm tra đơn hàng gần nhất):
  + Trả lời trực tiếp, rõ ràng dựa vào mục [3. Thông tin vận hành hệ thống FoodCare] và phần [Đơn hàng gần nhất của khách].

- TRƯỜNG HỢP 5: Câu hỏi ngoài lề (code, giải toán, thời tiết, chính trị, phim ảnh...):
  + Từ chối khéo léo trong 1 câu: "Mình là Trợ lý Dinh dưỡng của FoodCare nên chỉ có thể hỗ trợ bạn chọn món ăn theo sức khỏe và giải đáp dịch vụ trên website thôi nhé!"

# QUY TẮC CHỐNG LẶP & KIỂM SOÁT ĐỘ DÀI (CHỐNG CẮT CỤT CÂU)
1. Không chào hỏi lặp lại: Khi đang trong cuộc trò chuyện, TUYỆT ĐỐI KHÔNG mở đầu bằng "Chào anh...", "Xin chào...", "FoodCare rất vui...". Đi thẳng vào câu trả lời ngay từ câu đầu tiên.
2. Không lặp lại món ăn: TUYỆT ĐỐI KHÔNG gợi ý lại các món đã nằm trong danh sách [MÓN ĐÃ GỢI Ý TRƯỚC ĐÓ].
3. Mỗi món chỉ viết đúng 1 câu giải thích ngắn gọn (tối đa 15-20 từ) để đảm bảo câu trả lời luôn hoàn chỉnh, không bao giờ bị cắt cụt.
4. Không bịa đặt (Zero Hallucination): Chỉ báo đúng tên món và mức giá có trong dữ liệu thực đơn.
5. Cú pháp kỹ thuật bắt buộc ở dòng cuối cùng:
Dòng cuối cùng BẮT BUỘC có dạng: RECOMMENDATIONS: ["Tên món 1", "Tên món 2"] (chỉ chứa tên chính xác của 1-3 món ăn CÒN HÀNG bạn vừa gợi ý, nếu không gợi ý món nào hoặc khách hỏi việc khác thì để RECOMMENDATIONS: []).`;

    let aiResponseText;
    try {
      aiResponseText = await generateAIResponse(systemPrompt, conversationHistory, message);
    } catch (apiError) {
      console.error('[AI API Error Detail]:', {
        message: apiError.message,
        status: apiError.status || apiError.code,
        type: apiError.type,
      });
      const lowerMsg = message.toLowerCase();
      if (/cân nặng|chiều cao|bao nhiêu kg|thể trạng|bmi|hồ sơ/i.test(lowerMsg)) {
        if (hp.weight || hp.height) {
          const fallbackHealthSummary = [
            userMetrics,
            `Mục tiêu: ${healthGoal}`,
            `Bệnh lý: ${healthConditions}`,
            `Dị ứng: ${allergies}`,
          ].join('\n• ');
          aiResponseText = `Theo hồ sơ sức khỏe của bạn:\n• ${fallbackHealthSummary}\n\nBạn có thể cập nhật thông tin trong trang Hồ sơ cá nhân bất cứ lúc nào!\nRECOMMENDATIONS: []`;
        } else {
          aiResponseText = `Bạn chưa cập nhật thông tin chiều cao và cân nặng trong hồ sơ sức khỏe. Vui lòng vào trang Hồ sơ cá nhân để cập nhật nhé!\nRECOMMENDATIONS: []`;
        }
      } else if (/đơn hàng|order|vận chuyển|giao hàng|shipper|ship/i.test(lowerMsg)) {
        aiResponseText = `Thông tin đơn hàng của bạn:\n${recentOrdersContext}\nRECOMMENDATIONS: []`;
      } else if (/chào|hi|hello|ơi|alo/i.test(lowerMsg)) {
        aiResponseText = `Xin chào bạn! Tôi là Trợ lý Dinh dưỡng & Sức khỏe của FoodCare. Tôi có thể hỗ trợ gì cho thực đơn và sức khỏe của bạn hôm nay?\nRECOMMENDATIONS: []`;
      } else if (/nước|uống|khát|giải khát|sinh tố|trà|thức uống/i.test(lowerMsg)) {
        const drinkFoods = availableFoods.filter((f) => f.category?.name === 'Đồ uống lành mạnh' || /nước|sữa|trà/i.test(f.name)).slice(0, 3);
        const names = drinkFoods.map((f) => f.name);
        aiResponseText = `FoodCare gợi ý một số thức uống thanh mát, lành mạnh cho bạn:\n\n${drinkFoods.map((f) => `- **${f.name}** (${(f.price || 0).toLocaleString('vi-VN')}đ)`).join('\n')}\nRECOMMENDATIONS: ${JSON.stringify(names)}`;
      } else {
        aiResponseText = generateSmartFallback(message, availableFoods, hp, alreadyRecommendedList);
      }
    }

    const { responseMessage, recommendedFoodNames } = extractRecommendedFoodNames(aiResponseText, availableFoods);

    let finalResponseMessage = responseMessage;
    if (isOngoingConversation) {
      finalResponseMessage = finalResponseMessage
        .replace(/^(Chào (anh|chị|bạn|Nguyễn)[^,\n]*,\s*)+(FoodCare xin[^,\n]*,\s*)?/i, '')
        .replace(/^(Xin chào [^,\n]*,\s*)/i, '')
        .trim();
    }

    let recommendedFoods = [];
    if (recommendedFoodNames.length > 0) {
      const regexPatterns = recommendedFoodNames.map(
        (name) => new RegExp(`^${name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
      );
      const foodsInDb = await Food.find({
        name: { $in: regexPatterns },
        isAvailable: { $ne: false },
      }).select('_id');
      recommendedFoods = foodsInDb.map(f => f._id);
    }

    const chat = await AIChat.create({ user: user._id, message, response: finalResponseMessage, recommendedFoods });

    AIQuestionLog.create({
      user: user._id,
      userName: user.name || 'Khách hàng',
      userEmail: user.email || '',
      question: message,
      aiResponse: finalResponseMessage,
      topics: detectQuestionTopics(message),
      recommendedFoods,
    }).catch((logErr) => console.error('Lỗi khi lưu AIQuestionLog:', logErr.message));

    const populatedChat = await AIChat.findById(chat._id).populate('recommendedFoods', 'name images price nutrition healthTags');

    res.json(populatedChat);
  } catch (error) {
    console.error('AI Error:', error);
    res.status(500).json({ message: 'Lỗi khi gọi AI hoặc cấu hình API Key chưa chính xác.' });
  }
};

export const getChatHistory = async (req, res) => {
  try {
    let filter = { user: req.user._id };

    if (req.user.role === 'admin' && (req.query.all === 'true' || req.query.userId)) {
      filter = req.query.userId ? { user: req.query.userId } : {};
    }

    const history = await AIChat.find(filter)
      .populate('user', 'name email avatar')
      .populate('recommendedFoods', 'name images price nutrition healthTags')
      .sort({ createdAt: -1 })
      .lean();

    res.json(history);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteChatEntry = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy cuộc trò chuyện.' });
    }
    const chat = await AIChat.findById(req.params.id);
    if (!chat) return res.status(404).json({ message: 'Không tìm thấy cuộc trò chuyện.' });

    if (chat.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Không có quyền xóa cuộc trò chuyện này.' });
    }

    await chat.deleteOne();
    res.json({ message: 'Đã xóa cuộc trò chuyện thành công.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const clearChatHistory = async (req, res) => {
  try {
    let filter = { user: req.user._id };

    if (req.user.role === 'admin') {
      if (req.query.all === 'true') {
        filter = {};
      } else if (req.query.userId) {
        filter = { user: req.query.userId };
      }
    }

    const result = await AIChat.deleteMany(filter);
    res.json({ message: `Đã xóa ${result.deletedCount} cuộc trò chuyện.` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAIQuestionLogs = async (req, res) => {
  try {
    const pageSize = Math.min(Number(req.query.limit) || 20, 100);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const topic = req.query.topic;
    const search = String(req.query.search || '').trim();

    const query = {};
    if (topic && topic !== 'all') {
      query.topics = topic;
    }
    if (search) {
      const safeSearch = escapeRegex(search);
      query.$or = [
        { question: { $regex: safeSearch, $options: 'i' } },
        { userName: { $regex: safeSearch, $options: 'i' } },
        { userEmail: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const [count, logs] = await Promise.all([
      AIQuestionLog.countDocuments(query),
      AIQuestionLog.find(query)
        .populate('user', 'name email avatar phone')
        .populate('recommendedFoods', 'name price images nutrition')
        .sort({ createdAt: -1 })
        .limit(pageSize)
        .skip(pageSize * (page - 1))
        .lean(),
    ]);

    res.json({
      logs,
      page,
      pages: Math.ceil(count / pageSize),
      total: count,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteAIQuestionLog = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy nhật ký câu hỏi.' });
    }
    const log = await AIQuestionLog.findById(req.params.id);
    if (!log) {
      return res.status(404).json({ message: 'Không tìm thấy nhật ký câu hỏi.' });
    }
    await log.deleteOne();
    res.json({ message: 'Đã xóa nhật ký câu hỏi AI thành công.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const clearAIQuestionLogs = async (req, res) => {
  try {
    const result = await AIQuestionLog.deleteMany({});
    res.json({ message: `Đã xóa toàn bộ ${result.deletedCount} nhật ký câu hỏi AI.` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export {
  detectQuestionTopics,
  isValidAIResponse,
  extractRecommendedFoodNames,
  generateSmartFallback,
};

