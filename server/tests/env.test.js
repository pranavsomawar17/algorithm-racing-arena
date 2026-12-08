import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildEnv } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envModulePath = path.resolve(__dirname, '../config/env.js');

test('buildEnv throws in production when JWT_SECRET is missing, blank, or uses dev defaults', () => {
  assert.throws(
    () => buildEnv({ NODE_ENV: 'production' }),
    /JWT_SECRET must be set/
  );

  assert.throws(
    () => buildEnv({ NODE_ENV: 'production', JWT_SECRET: '   ' }),
    /JWT_SECRET must be set/
  );

  assert.throws(
    () =>
      buildEnv({
        NODE_ENV: 'production',
        JWT_SECRET: 'codyza_dev_fallback_secret_change_in_prod',
      }),
    /JWT_SECRET must be set/
  );

  assert.throws(
    () =>
      buildEnv({
        NODE_ENV: 'production',
        JWT_SECRET: 'change_this_to_a_long_random_secret_in_production',
      }),
    /JWT_SECRET must be set/
  );
});

test('buildEnv requires Docker isolation or restricted container attestation in production', () => {
  const prodDefault = buildEnv({
    NODE_ENV: 'production',
    JWT_SECRET: 'super_secure_production_secret_2026',
  });
  assert.equal(prodDefault.executionMode, 'docker');

  assert.throws(
    () =>
      buildEnv({
        NODE_ENV: 'production',
        JWT_SECRET: 'super_secure_production_secret_2026',
        EXECUTION_MODE: 'subprocess',
      }),
    /requires Docker isolation/
  );

  const restrictedOk = buildEnv({
    NODE_ENV: 'production',
    JWT_SECRET: 'super_secure_production_secret_2026',
    EXECUTION_MODE: 'subprocess',
    RESTRICTED_CONTAINER_ISOLATED: 'true',
  });
  assert.equal(restrictedOk.executionMode, 'subprocess');
  assert.equal(restrictedOk.restrictedContainerIsolated, true);
});

test('startup fails immediately when NODE_ENV=production and JWT_SECRET is missing', () => {
  const res = spawnSync(process.execPath, [envModulePath], {
    cwd: os.tmpdir(),
    env: {
      PATH: process.env.PATH,
      NODE_ENV: 'production',
    },
    encoding: 'utf8',
  });
  assert.notEqual(res.status, 0);
  assert.match(res.stderr, /JWT_SECRET must be set/);
});
