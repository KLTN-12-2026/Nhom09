import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBMI,
  calculateBMR,
  calculateMacroGoals,
  calculateTDEE,
  checkFoodHealthConflict,
} from './nutritionCalculator.js';

test('calculateBMR and calculateTDEE calculate Mifflin-St Jeor values accurately', () => {
  const bmrMale = calculateBMR({ weight: 70, height: 175, age: 25, gender: 'male' });
  assert.equal(bmrMale, 1674);
  assert.equal(calculateTDEE(bmrMale, 'moderate'), Math.round(1674 * 1.55));

  const bmrFemale = calculateBMR({ weight: 55, height: 160, age: 25, gender: 'female' });
  assert.equal(bmrFemale, 1264);
  assert.equal(calculateBMR({ weight: 0, height: 160, age: 25, gender: 'female' }), null);
});

test('calculateBMI classifies WHO Asian categories properly', () => {
  assert.equal(calculateBMI(45, 170).bmi, 15.6);
  assert.match(calculateBMI(45, 170).category, /Thiếu cân/);

  assert.equal(calculateBMI(60, 168).bmi, 21.3);
  assert.match(calculateBMI(60, 168).category, /Bình thường/);

  assert.equal(calculateBMI(75, 170).bmi, 26.0);
  assert.match(calculateBMI(75, 170).category, /Béo phì/);
});

test('calculateMacroGoals enforces minimum 1200 kcal floor and positive macros', () => {
  const goals = calculateMacroGoals({
    weight: 50,
    height: 155,
    age: 30,
    gender: 'female',
    activityLevel: 'sedentary',
    goal: 'weight_loss',
  });

  assert.ok(goals);
  assert.ok(goals.targetCalories >= 1200);
  assert.ok(goals.macros.protein.grams > 0);
  assert.ok(goals.macros.fat.grams > 0);
  assert.ok(goals.macros.carbs.grams >= 0);
});

test('checkFoodHealthConflict detects both ingredient allergies and medical conditions', () => {
  const food = {
    name: 'Tôm sú sốt bơ tỏi',
    ingredients: ['Tôm biển', 'Tỏi', 'Bơ'],
    warningFor: ['Cao huyết áp'],
  };

  const conflict = checkFoodHealthConflict(food, {
    allergies: ['Hải sản (Tôm, Cua, Mực)'],
    conditions: ['Cao huyết áp'],
  });

  assert.equal(conflict.hasConflict, true);
  assert.equal(conflict.warnings.length, 2);
  assert.equal(conflict.warnings[0].type, 'allergy');
  assert.equal(conflict.warnings[1].type, 'condition');

  const safeFood = {
    name: 'Salad ức gà',
    ingredients: ['Ức gà', 'Xà lách'],
    warningFor: [],
  };
  assert.equal(
    checkFoodHealthConflict(safeFood, { allergies: ['Hải sản'], conditions: ['Cao huyết áp'] }).hasConflict,
    false,
  );
});
