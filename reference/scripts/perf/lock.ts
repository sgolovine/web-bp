import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { LOCK_FILE, LOCK_WAIT_MS } from './const.ts';

/** Whether the process that wrote the lock is still there. */
function alive(pid: number): boolean {
  try {
    // signal 0 sends nothing: it only asks whether the process can be signaled
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // no permission means it exists and belongs to someone else
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
}

/** Takes the lock if it is free, or left behind by a run that is gone. */
function take(file: string): boolean {
  try {
    // `wx` fails when the file is there, so two runs can't both take it
    writeFileSync(file, String(process.pid), { flag: 'wx' });
    return true;
  } catch {
    const holder = Number(readFileSync(file, 'utf8'));
    if (Number.isInteger(holder) && alive(holder)) {
      return false;
    }
    // a run that was killed leaves its lock behind
    rmSync(file, { force: true });
    return take(file);
  }
}

/**
 * Runs `task` while holding the machine's one measuring lock, waiting for a run that holds it.
 * Two runs at once time each other's builds: a branch compared with itself came out 85 ms
 * slower that way. The lock is in the script so that nobody has to remember it.
 */
export async function withLock<Result>(
  task: () => Promise<Result>,
  file = LOCK_FILE,
  waitMs = LOCK_WAIT_MS,
): Promise<Result> {
  if (!take(file)) {
    console.log(`Another run is measuring (${file}). Waiting for it to finish.`);
    await new Promise<void>((resolve) => {
      const timer = setInterval(() => {
        if (take(file)) {
          clearInterval(timer);
          resolve();
        }
      }, waitMs);
    });
  }
  try {
    return await task();
  } finally {
    rmSync(file, { force: true });
  }
}
