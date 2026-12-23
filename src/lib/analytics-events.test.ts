import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contactEvent, measurementId } from './analytics-events.ts';

test('links that start a conversation are told apart from ordinary ones', () => {
  assert.equal(contactEvent('https://wa.me/96890000000?text=hi'), 'whatsapp_click');
  assert.equal(contactEvent('tel:+96890000000'), 'phone_click');
  assert.equal(contactEvent('mailto:a@b.co'), 'email_click');
  assert.equal(contactEvent('/services/'), null);
  assert.equal(contactEvent('https://example.com/https://wa.me/'), null);
});

test('measurement stays off without a proper GA4 ID', () => {
  assert.equal(measurementId('G-ABC123DEF4'), 'G-ABC123DEF4');
  for (const bad of [undefined, '', 'UA-1234-1', "G-1');alert(1)//"]) assert.equal(measurementId(bad), '');
});
