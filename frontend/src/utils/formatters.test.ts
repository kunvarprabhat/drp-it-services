import test from 'node:test';
import assert from 'node:assert/strict';
import { formatPhoneNumber, isValidEmail, isValidPhone } from './formatters.ts';

test('isValidEmail validates standard email addresses', () => {
  assert.equal(isValidEmail('contact@drpits.com'), true);
  assert.equal(isValidEmail('  team@company.co.in  '), true);
  assert.equal(isValidEmail('invalid-email'), false);
  assert.equal(isValidEmail('missing@domain'), false);
});

test('isValidPhone validates optional phone numbers', () => {
  assert.equal(isValidPhone(''), true);
  assert.equal(isValidPhone('+91 98765 43210'), true);
  assert.equal(isValidPhone('123'), false);
  assert.equal(isValidPhone('abc-1234567'), false);
});

test('formatPhoneNumber normalizes whitespace', () => {
  assert.equal(formatPhoneNumber('  +91   98765  43210 '), '+91 98765 43210');
});
