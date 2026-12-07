import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import Order from '../models/Order.js';
import User from '../models/User.js';
import { admin } from '../middleware/authMiddleware.js';
import {
  escapeRegex,
  getAdminEmails,
  isAdminEmail,
  isValidMediaUrl,
  safeTimingEqualHex,
} from '../utils/securityHelpers.js';
import {
  calculateLoyaltyTier,
  getDiscountRateForTier,
  syncUserLoyaltyStats,
} from '../utils/loyaltyHelpers.js';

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

test('getAdminEmails and isAdminEmail support configured and builtin admin emails', () => {
  const prevAdminEmail = process.env.ADMIN_EMAIL;
  process.env.ADMIN_EMAIL = 'boss@example.com, co-admin@example.com';

  try {
    const emails = getAdminEmails();
    assert.ok(emails.includes('boss@example.com'));
    assert.ok(emails.includes('co-admin@example.com'));
    assert.ok(emails.includes('admin@foodcare.ai'));
    assert.equal(isAdminEmail(' BOSS@example.com '), true);
    assert.equal(isAdminEmail('customer@example.com'), false);
  } finally {
    if (prevAdminEmail === undefined) delete process.env.ADMIN_EMAIL;
    else process.env.ADMIN_EMAIL = prevAdminEmail;
  }
});

test('escapeRegex neutralizes regex metacharacters', () => {
  const malicious = '((((a+)+)+)$^[].*?)';
  const escaped = escapeRegex(malicious);
  const compiled = new RegExp(escaped, 'i');
  assert.equal(compiled.test(malicious), true);
  assert.equal(compiled.test('aaaa'), false);
});

test('safeTimingEqualHex compares matching and mismatching hex digests', () => {
  const digest = crypto.createHmac('sha256', 'secret').update('payload').digest('hex');
  assert.equal(safeTimingEqualHex(digest, digest.toUpperCase()), true);
  assert.equal(safeTimingEqualHex(digest, digest.slice(0, -2) + '00'), false);
  assert.equal(safeTimingEqualHex(digest, 'not-hex'), false);
});

test('isValidMediaUrl accepts local /uploads paths and http(s) URLs only', () => {
  assert.equal(isValidMediaUrl('/uploads/reviews/pic.webp'), true);
  assert.equal(isValidMediaUrl('https://cdn.example.com/pic.webp'), true);
  assert.equal(isValidMediaUrl('javascript:alert(1)'), false);
  assert.equal(isValidMediaUrl('data:text/html,<script>'), false);
});

test('admin middleware authorizes all configured admin emails and blocks regular users', () => {
  const prevAdminEmail = process.env.ADMIN_EMAIL;
  process.env.ADMIN_EMAIL = 'thanhtinnguyen870@gmail.com';

  try {
    let nextCalled = false;
    const res1 = createMockRes();
    admin(
      { user: { role: 'admin', email: 'admin@foodcare.ai' } },
      res1,
      () => {
        nextCalled = true;
      },
    );
    assert.equal(nextCalled, true);

    const res2 = createMockRes();
    admin({ user: { role: 'user', email: 'admin@foodcare.ai' } }, res2, () => {});
    assert.equal(res2.statusCode, 403);

    const res3 = createMockRes();
    admin({ user: { role: 'admin', email: 'intruder@example.com' } }, res3, () => {});
    assert.equal(res3.statusCode, 403);
  } finally {
    if (prevAdminEmail === undefined) delete process.env.ADMIN_EMAIL;
    else process.env.ADMIN_EMAIL = prevAdminEmail;
  }
});

test('calculateLoyaltyTier and getDiscountRateForTier return expected tiers and discounts', () => {
  assert.equal(calculateLoyaltyTier(0), 'Thành viên');
  assert.equal(calculateLoyaltyTier(4999999), 'Thành viên');
  assert.equal(calculateLoyaltyTier(5000000), 'Vàng');
  assert.equal(calculateLoyaltyTier(19999999), 'Vàng');
  assert.equal(calculateLoyaltyTier(20000000), 'Kim Cương');

  assert.equal(getDiscountRateForTier('Thành viên'), 0);
  assert.equal(getDiscountRateForTier('Vàng'), 0.05);
  assert.equal(getDiscountRateForTier('Kim Cương'), 0.1);
});

test('syncUserLoyaltyStats recomputes totalSpent and tier idempotently from completed paid orders', async (t) => {
  let savedCount = 0;
  const fakeUser = {
    _id: '665f17cd76136d98f65abc99',
    totalSpent: 0,
    tier: 'Thành viên',
    async save() {
      savedCount += 1;
      return this;
    },
  };

  t.mock.method(User, 'findById', async () => fakeUser);
  t.mock.method(Order, 'aggregate', async () => [{ totalSpent: 6500000 }]);

  const updated = await syncUserLoyaltyStats(fakeUser._id);
  assert.equal(savedCount, 1);
  assert.equal(updated.totalSpent, 6500000);
  assert.equal(updated.tier, 'Vàng');
});
