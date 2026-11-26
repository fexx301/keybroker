import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adminOnly, hasAdminPermission } from '../src/core/guard.js';
import { Invalid } from '../src/core/operations.js';

test('admin check: only an explicit ADMINISTER permission counts; anything else fails closed', () => {
  assert.equal(hasAdminPermission({ permissions: { ADMINISTER: { havePermission: true } } }), true);
  assert.equal(hasAdminPermission({ permissions: { ADMINISTER: { havePermission: false } } }), false);
  assert.equal(hasAdminPermission({ permissions: { ADMINISTER: { havePermission: 'true' } } }), false);
  assert.equal(hasAdminPermission({ permissions: {} }), false);
  assert.equal(hasAdminPermission(null), false); // Jira answered with an error: no body
});

test('admin-only functions: a non-admin is refused before the function runs', async () => {
  let ran = 0;
  const fn = adminOnly(async () => (ran++, 'done'), async () => {
    throw new Error('Jira administrator permission is required');
  });
  await assert.rejects(fn({ payload: { id: 'x' } }), /administrator permission is required/);
  assert.equal(ran, 0);
});

test('admin-only functions: an admin runs it; validation errors come back as plain messages', async () => {
  const ok = adminOnly(async (payload, context) => `${payload.id}:${context.accountId}`, async () => {});
  assert.equal(await ok({ payload: { id: 'x' }, context: { accountId: 'a1' } }), 'x:a1');
  const bad = adminOnly(async () => {
    throw new Invalid('name must be lowercase');
  }, async () => {});
  await assert.rejects(bad({}), (e) => !(e instanceof Invalid) && e.message === 'name must be lowercase');
});
