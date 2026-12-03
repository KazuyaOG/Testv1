import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCreditEstimate,
  clampSecondsPerClip,
  GPU_SPECS,
  MONTHLY_FREE_CREDIT_USD,
} from './calculator';

test('MONTHLY_FREE_CREDIT_USD is 30', () => {
  assert.equal(MONTHLY_FREE_CREDIT_USD, 30);
});

test('clampSecondsPerClip clamps between 20 and 120', () => {
  assert.equal(clampSecondsPerClip(5), 20);
  assert.equal(clampSecondsPerClip(20), 20);
  assert.equal(clampSecondsPerClip(65.4), 65);
  assert.equal(clampSecondsPerClip(180), 120);
  assert.equal(clampSecondsPerClip(Number.NaN), 45);
});

test('calculateCreditEstimate computes H100 credit metrics accurately', () => {
  const est = calculateCreditEstimate('H100', 45);
  assert.equal(est.hourlyRate, GPU_SPECS.H100.hourlyRate);
  // $30 / $3.95 = 7.5949... hours
  assert.ok(Math.abs(est.totalFreeHours - 30 / 3.95) < 1e-6);
  // 7.5949... * 3600 / 45 = 607.59 -> floor = 607 clips
  assert.equal(est.estimatedClipsPerMonth, 607);
  // Cost per 45s clip on H100 = (3.95 / 3600) * 45 = 0.049375
  assert.ok(Math.abs(est.costPerClipUsd - 0.049375) < 1e-6);
});

test('calculateCreditEstimate reflects higher cost on B200+', () => {
  const h100 = calculateCreditEstimate('H100', 60);
  const b200 = calculateCreditEstimate('B200+', 60);
  assert.ok(b200.totalFreeHours < h100.totalFreeHours);
  assert.ok(b200.estimatedClipsPerMonth < h100.estimatedClipsPerMonth);
  assert.ok(b200.costPerClipUsd > h100.costPerClipUsd);
});
