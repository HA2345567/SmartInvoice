import { expect, test } from 'bun:test';
import { clientInput } from '../../lib/client-input';

test('customer details normalize before duplicate checks', () => {
  expect(clientInput.parse({ name: '  Studio North ', email: ' BILLING@EXAMPLE.COM ' })).toEqual({
    name: 'Studio North', email: 'billing@example.com', currency: 'USD',
  });
});

test('customer writes reject whitespace names, wrong types and invalid currency', () => {
  for (const fields of [{ name: ' ' }, { name: 42 }, { company: 42 }, { address: [] },
    { gstNumber: {} }, { currency: 'invalid' }, { email: 'invalid' }]) {
    expect(clientInput.safeParse({ name: 'Customer', email: 'customer@example.com', ...fields }).success).toBe(false);
  }
});

test('client ownership fields cannot enter the write payload', () => {
  const data = clientInput.parse({ name: 'Customer', email: 'customer@example.com', userId: 'foreign', id: 'foreign' });
  expect('userId' in data).toBe(false);
  expect('id' in data).toBe(false);
});
