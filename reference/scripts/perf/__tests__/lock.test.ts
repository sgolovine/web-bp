import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, it, vi } from 'vitest';
import { withLock } from '../lock.ts';

const folder = mkdtempSync(join(tmpdir(), 'starter-lock-'));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

it('holds the lock while the task runs, and lets go when it ends or throws', async () => {
  const file = join(folder, 'held.lock');
  await withLock(async () => {
    expect(readFileSync(file, 'utf8')).toBe(String(process.pid));
  }, file);
  expect(existsSync(file)).toBe(false);
  await expect(
    withLock(async () => {
      throw new Error('the run broke');
    }, file),
  ).rejects.toThrow('the run broke');
  expect(existsSync(file)).toBe(false);
});

it('makes a second run wait for the first', async () => {
  const file = join(folder, 'queue.lock');
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  const log: string[] = [];
  const run = (name: string, ms: number) =>
    withLock(
      async () => {
        log.push(`${name} starts`);
        await new Promise((resolve) => setTimeout(resolve, ms));
        log.push(`${name} ends`);
      },
      file,
      10,
    );
  await Promise.all([run('first', 60), run('second', 0)]);
  expect(log).toEqual(['first starts', 'first ends', 'second starts', 'second ends']);
});

it('takes over the lock of a run that is gone', async () => {
  const file = join(folder, 'stale.lock');
  // no process has this id: the run that wrote it was killed
  writeFileSync(file, '2147483646');
  const ran = await withLock(async () => 'ran', file, 10);
  expect(ran).toBe('ran');
});
