import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';

process.env.NODE_ENV = 'production';
process.env.RAZORPAY_TEST_MODE = 'true';
process.env.RAZORPAY_KEY_SECRET = 'unit-test-secret';
const { calculateFees, verifyPaymentSignature, isTestMode, createRazorpayOrder } = await import('../lib/razorpay-service.ts');

test('production never enables simulated checkout', () => assert.equal(isTestMode(), false));
test('a test order cannot bypass production signature validation', () => {
  assert.equal(verifyPaymentSignature('test_order_123', 'payment_123', 'anything'), false);
});
test('payment signatures accept only the correct order and payment', () => {
  const signature = createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update('order_123|payment_123').digest('hex');
  assert.equal(verifyPaymentSignature('order_123', 'payment_123', signature), true);
  assert.equal(verifyPaymentSignature('order_other', 'payment_123', signature), false);
  assert.equal(verifyPaymentSignature('order_123', 'payment_other', signature), false);
  assert.equal(verifyPaymentSignature('order_123', 'payment_123', 'invalid'), false);
});
test('missing credentials cannot approve a payment or create a dummy order', async () => {
  delete process.env.RAZORPAY_KEY_SECRET;
  assert.equal(verifyPaymentSignature('order_123', 'payment_123', 'a'.repeat(64)), false);
  await assert.rejects(createRazorpayOrder('job_123', 500, 'customer@example.com', '9000000000'));
});
test('fees are rounded to paise', () => {
  assert.deepEqual(calculateFees(199.99), { platformFee: 20, workerEarnings: 179.99 });
});
