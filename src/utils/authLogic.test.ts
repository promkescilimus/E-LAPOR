import test from 'node:test';
import assert from 'node:assert/strict';
import {
  authenticateUser,
  getAvailableRolesForAccount,
  getDefaultRoleForAccount,
} from './authLogic';

test('authenticateUser accepts valid admin credentials', async () => {
  const result = await authenticateUser('admin', 'admin123');
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.session.username, 'admin');
    assert.equal(result.session.accountType, 'admin');
  }
});

test('authenticateUser accepts valid kader credentials with whitespace/case trimming', async () => {
  const result = await authenticateUser(' Kader ', 'kader123');
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.session.username, 'kader');
    assert.equal(result.session.accountType, 'kader');
  }
});

test('authenticateUser rejects invalid password or unknown username', async () => {
  const badPass = await authenticateUser('admin', 'salah');
  assert.equal(badPass.ok, false);
  if (!badPass.ok) {
    assert.ok(badPass.error.includes('salah'));
  }

  const emptyFields = await authenticateUser('', '');
  assert.equal(emptyFields.ok, false);
});

test('role access rules restrict kader to kader view and admin to admin view', () => {
  assert.deepEqual(getAvailableRolesForAccount('kader'), ['kader']);
  assert.deepEqual(getAvailableRolesForAccount('admin'), ['admin']);
  assert.equal(getDefaultRoleForAccount('kader'), 'kader');
  assert.equal(getDefaultRoleForAccount('admin'), 'admin');
});
