import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Food from '../models/Food.js';
import Order from '../models/Order.js';
import {
  devSimulateGoogleLogin,
  loginUser,
  loginWithGoogle,
} from '../controllers/authController.js';
import { addOrderItems } from '../controllers/orderController.js';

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

test('loginUser rejects fallback/default passwords when bcrypt compare fails', async (t) => {
  const hashedRealPassword = await bcrypt.hash('StrongSecret!99', 10);
  t.mock.method(User, 'findOne', async () => ({
    _id: '665f17cd76136d98f65abc01',
    name: 'Admin User',
    email: 'admin@foodcare.ai',
    password: hashedRealPassword,
    role: 'admin',
    isBlocked: false,
  }));

  for (const backdoorPass of ['123456', 'Admin@123456', 'admin123']) {
    const res = createMockRes();
    await loginUser({ body: { email: 'admin@foodcare.ai', password: backdoorPass } }, res);
    assert.equal(res.statusCode, 401);
  }
});

test('devSimulateGoogleLogin is blocked in production mode', async () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevEnableDevAuth = process.env.ENABLE_DEV_AUTH;
  process.env.NODE_ENV = 'production';
  delete process.env.ENABLE_DEV_AUTH;

  try {
    const res = createMockRes();
    await devSimulateGoogleLogin({ body: { email: 'admin@foodcare.ai' } }, res);
    assert.equal(res.statusCode, 403);
  } finally {
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
    if (prevEnableDevAuth === undefined) delete process.env.ENABLE_DEV_AUTH;
    else process.env.ENABLE_DEV_AUTH = prevEnableDevAuth;
  }
});

test('loginWithGoogle rejects unverified/forged JWT when Google verification fails', async (t) => {
  const prevClientId = process.env.GOOGLE_CLIENT_ID;
  process.env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';

  t.mock.method(globalThis, 'fetch', async () => ({
    ok: false,
    status: 400,
    async json() {
      return { error_description: 'Invalid Value' };
    },
  }));

  try {
    const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({
        sub: 'attacker-sub',
        email: 'admin@foodcare.ai',
        aud: 'test-client-id.apps.googleusercontent.com',
        email_verified: true,
      }),
    ).toString('base64url');
    const forgedToken = `${header}.${payload}.`;

    const res = createMockRes();
    await loginWithGoogle({ body: { credential: forgedToken } }, res);
    assert.equal(res.statusCode, 401);
  } finally {
    if (prevClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = prevClientId;
  }
});

test('addOrderItems rolls back reserved stock if a subsequent item fails atomic reservation', async (t) => {
  const foodId1 = '665f17cd76136d98f65abc11';
  const foodId2 = '665f17cd76136d98f65abc12';

  const mockFoods = [
    { _id: foodId1, name: 'Salad ức gà', price: 50000, stock: 5, isAvailable: true, images: ['img1.jpg'] },
    { _id: foodId2, name: 'Cơm gạo lứt', price: 60000, stock: 5, isAvailable: true, images: ['img2.jpg'] },
  ];

  t.mock.method(Food, 'find', () => ({
    select: () => ({
      lean: async () => mockFoods,
    }),
  }));

  let decrementCalls = 0;
  t.mock.method(Food, 'findOneAndUpdate', async (filter) => {
    decrementCalls += 1;
    if (filter._id === foodId1) {
      return { _id: foodId1, stock: 4 };
    }
    return null;
  });

  let bulkRollbackOps = null;
  t.mock.method(Food, 'bulkWrite', async (ops) => {
    bulkRollbackOps = ops;
    return { modifiedCount: ops.length };
  });

  const saveMock = t.mock.method(Order.prototype, 'save', async function () {
    return this;
  });

  const req = {
    user: { _id: '665f17cd76136d98f65abc00', tier: 'Thành viên' },
    app: { get: () => null },
    body: {
      items: [
        { food: foodId1, quantity: 1 },
        { food: foodId2, quantity: 2 },
      ],
      shippingAddress: '123 Lê Duẩn, Đà Nẵng',
      phone: '0912345678',
      email: 'customer@example.com',
      paymentMethod: 'COD',
      totalAmount: 170000,
    },
  };
  const res = createMockRes();

  await addOrderItems(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(decrementCalls, 2);
  assert.equal(saveMock.mock.callCount(), 0);
  assert.ok(Array.isArray(bulkRollbackOps));
  assert.equal(bulkRollbackOps.length, 1);
  assert.equal(bulkRollbackOps[0].updateOne.filter._id, foodId1);
  assert.deepEqual(bulkRollbackOps[0].updateOne.update.$inc, { soldCount: -1, stock: 1 });
});
