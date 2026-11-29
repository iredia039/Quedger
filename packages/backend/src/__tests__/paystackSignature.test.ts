import crypto from 'node:crypto';
import { verifyPaystackWebhookSignature } from '../services/paystackService.js';

describe('current Paystack webhook signatures', () => {
  const secret = 'whsec_test-signing-secret';
  const rawBody = Buffer.from('{"event":"ping","data":{}}');

  function sign(timestamp: number): string {
    const digest = crypto
      .createHmac('sha512', secret)
      .update(`${timestamp}.`, 'utf8')
      .update(rawBody)
      .digest('hex');
    return `t=${timestamp},v1=whk_test-key:${digest}`;
  }

  it('accepts a valid current signature with a timestamp in the replay window', () => {
    const timestamp = Math.floor(Date.now() / 1000);
    expect(verifyPaystackWebhookSignature(rawBody, sign(timestamp), 'current', secret)).toBe(true);
  });

  it('rejects a signature outside the five-minute replay window', () => {
    const timestamp = Math.floor(Date.now() / 1000) - 301;
    expect(verifyPaystackWebhookSignature(rawBody, sign(timestamp), 'current', secret)).toBe(false);
  });

  it('rejects a modified raw body and malformed signature fields', () => {
    const timestamp = Math.floor(Date.now() / 1000);
    expect(verifyPaystackWebhookSignature(Buffer.from('tampered'), sign(timestamp), 'current', secret)).toBe(false);
    expect(verifyPaystackWebhookSignature(rawBody, `t=${timestamp},v1=bad`, 'current', secret)).toBe(false);
  });

  it('rejects the current signature format when no signing secret is configured', () => {
    const timestamp = Math.floor(Date.now() / 1000);
    expect(verifyPaystackWebhookSignature(rawBody, sign(timestamp), 'current', null)).toBe(false);
  });
});
