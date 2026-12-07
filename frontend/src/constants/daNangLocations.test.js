import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DA_NANG_DISTRICTS,
  DA_NANG_WARDS_BY_DISTRICT,
  getWardsByDistrict,
  isValidDistrictWard,
} from './daNangLocations.js';

test('DA_NANG_DISTRICTS contains all 6 Da Nang urban districts with expected ward counts under Resolution 1251', () => {
  assert.deepEqual(DA_NANG_DISTRICTS, [
    'Quận Hải Châu',
    'Quận Thanh Khê',
    'Quận Sơn Trà',
    'Quận Ngũ Hành Sơn',
    'Quận Liên Chiểu',
    'Quận Cẩm Lệ',
  ]);

  const expectedCounts = {
    'Quận Hải Châu': 9,
    'Quận Thanh Khê': 6,
    'Quận Sơn Trà': 6,
    'Quận Ngũ Hành Sơn': 4,
    'Quận Liên Chiểu': 5,
    'Quận Cẩm Lệ': 6,
  };

  let totalWards = 0;
  for (const district of DA_NANG_DISTRICTS) {
    const wards = DA_NANG_WARDS_BY_DISTRICT[district];
    assert.equal(wards.length, expectedCounts[district]);
    assert.equal(new Set(wards).size, wards.length);
    for (const ward of wards) {
      assert.match(ward, /^Phường /);
    }
    totalWards += wards.length;
  }
  assert.equal(totalWards, 36);
});

test('getWardsByDistrict returns accurate wards and handles invalid or prototype keys safely', () => {
  const haiChauWards = getWardsByDistrict('Quận Hải Châu');
  assert.ok(haiChauWards.includes('Phường Hải Châu'));
  assert.ok(haiChauWards.includes('Phường Phước Ninh'));
  assert.ok(haiChauWards.includes('Phường Bình Thuận'));

  assert.deepEqual(getWardsByDistrict(''), []);
  assert.deepEqual(getWardsByDistrict('Huyện Hòa Vang'), []);
  assert.deepEqual(getWardsByDistrict(null), []);
  assert.deepEqual(getWardsByDistrict('toString'), []);
  assert.deepEqual(getWardsByDistrict('__proto__'), []);
});

test('isValidDistrictWard accepts valid pairs and rejects mismatched district-ward pairs', () => {
  assert.equal(isValidDistrictWard('Quận Ngũ Hành Sơn', 'Phường Mỹ An'), true);
  assert.equal(isValidDistrictWard('Quận Sơn Trà', 'Phường An Hải Nam'), true);
  assert.equal(isValidDistrictWard('Quận Hải Châu', 'Phường Mỹ An'), false);
  assert.equal(isValidDistrictWard('Quận Hải Châu', ''), false);
  assert.equal(isValidDistrictWard('', 'Phường Hải Châu'), false);
});
