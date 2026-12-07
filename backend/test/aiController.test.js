import test from 'node:test';
import assert from 'node:assert/strict';
import Food from '../models/Food.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
import AIChat from '../models/AIChat.js';
import AIQuestionLog from '../models/AIQuestionLog.js';
import {
  detectQuestionTopics,
  extractRecommendedFoodNames,
  generateSmartFallback,
  invalidateMenuCache,
  isValidAIResponse,
  recommendFood,
} from '../controllers/aiController.js';

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

test('detectQuestionTopics identifies health topics accurately', () => {
  assert.deepEqual(detectQuestionTopics('Tôi bị tiểu đường và muốn giảm cân'), [
    'Tiểu đường',
    'Giảm cân / Eat Clean',
  ]);
  assert.deepEqual(detectQuestionTopics('Ăn gì hôm nay?'), ['Tư vấn món ăn']);
});

test('isValidAIResponse rejects truncated fragments and accepts valid responses', () => {
  assert.equal(isValidAIResponse('Dựa'), false);
  assert.equal(isValidAIResponse('Món ăn giàu protein và'), false);
  assert.equal(isValidAIResponse('Xin chào!'), true);
  assert.equal(
    isValidAIResponse('Bạn nên ưu tiên Salad ức gà giàu đạm nạc, ít tinh bột nhanh để kiểm soát đường huyết.'),
    true,
  );
});

test('extractRecommendedFoodNames parses RECOMMENDATIONS JSON and strips tag from text', () => {
  const raw = 'Gợi ý **Salad ức gà** cho bạn.\n\nRECOMMENDATIONS: ["Salad ức gà", "Cơm gạo lứt"]';
  const result = extractRecommendedFoodNames(raw, []);
  assert.equal(result.responseMessage, 'Gợi ý **Salad ức gà** cho bạn.');
  assert.deepEqual(result.recommendedFoodNames, ['Salad ức gà', 'Cơm gạo lứt']);
});

test('generateSmartFallback filters out foods containing user allergies', () => {
  const foods = [
    { name: 'Tôm hấp sả', price: 90000, ingredients: ['Tôm biển', 'Sả'], nutrition: { calories: 220 } },
    { name: 'Salad ức gà', price: 65000, ingredients: ['Ức gà', 'Rau xanh'], nutrition: { calories: 310 } },
  ];

  const output = generateSmartFallback('gợi ý bữa trưa giảm cân', foods, {
    goal: 'weight_loss',
    allergies: ['Tôm'],
  });
  assert.doesNotMatch(output, /Tôm hấp sả/);
  assert.match(output, /Salad ức gà/);
});

test('recommendFood BMI fallback handles missing API keys without ReferenceError', async (t) => {
  const prevGemini = process.env.GEMINI_API_KEY;
  const prevGroq = process.env.GROQ_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.GROQ_API_KEY;
  invalidateMenuCache();

  t.mock.method(Food, 'find', () => ({
    populate: () => ({
      select: () => ({
        lean: async () => [
          {
            _id: '665f17cd76136d98f65abc21',
            name: 'Salad ức gà',
            price: 65000,
            isAvailable: true,
            nutrition: { calories: 310, protein: 28 },
            category: { name: 'Salad' },
          },
        ],
      }),
    }),
  }));

  t.mock.method(User, 'findById', () => ({
    populate: () => ({
      lean: async () => ({
        _id: '665f17cd76136d98f65abc01',
        name: 'Lan',
        tier: 'Thành viên',
        totalSpent: 0,
        healthProfile: { height: 165, weight: 58, goal: 'maintain' },
        favoriteFoods: [],
      }),
    }),
  }));

  t.mock.method(Order, 'find', () => ({
    sort: () => ({
      limit: () => ({
        lean: async () => [],
      }),
    }),
  }));

  let chatCallCount = 0;
  t.mock.method(AIChat, 'find', () => {
    chatCallCount += 1;
    if (chatCallCount === 1) {
      return {
        sort: () => ({
          limit: () => ({
            populate: () => ({
              lean: async () => [],
            }),
          }),
        }),
      };
    }
    return {};
  });

  const savedChat = {
    _id: '665f17cd76136d98f65abc77',
    message: 'Xem giúp chỉ số BMI hồ sơ của tôi',
    response: '',
    recommendedFoods: [],
  };
  t.mock.method(AIChat, 'create', async (doc) => {
    savedChat.response = doc.response;
    return savedChat;
  });
  t.mock.method(AIChat, 'findById', () => ({
    populate: async () => savedChat,
  }));
  t.mock.method(AIQuestionLog, 'create', async () => ({}));

  try {
    const req = {
      user: { _id: '665f17cd76136d98f65abc01', name: 'Lan', email: 'lan@example.com' },
      body: { message: 'Xem giúp chỉ số BMI hồ sơ của tôi' },
    };
    const res = createMockRes();
    await recommendFood(req, res);

    assert.equal(res.statusCode, 200);
    assert.match(savedChat.response, /BMI: 21\.3/);
    assert.match(savedChat.response, /165 cm/);
  } finally {
    invalidateMenuCache();
    if (prevGemini === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevGemini;
    if (prevGroq === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = prevGroq;
  }
});
