/**
 * Checks a branch's user notes:
 *
 *   pnpm release:check [--base origin/main]
 *
 * Every file in changelog/pending must follow the format, and a branch that changes the app
 * must add or edit one. CI runs it on pull requests, against the pull request's base.
 */
import { parseArgs } from 'node:util';
import { PENDING_DIR } from './const.ts';
import { appChanged, changedFiles, git, readPending } from './repo.ts';

const { values } = parseArgs({
  options: { base: { type: 'string', default: 'origin/main' } },
});

try {
  readPending();
  // from where the branch left its base, so what the base gained since doesn't count
  const from = git('merge-base', values.base, 'HEAD');
  // added or modified: a note this branch only deleted is not a note it wrote
  const written = changedFiles(from, 'HEAD', '--diff-filter=AM').some(
    (path) => path.startsWith(`${PENDING_DIR}/`) && path.endsWith('.md'),
  );
  if (appChanged(from, 'HEAD') && !written) {
    throw new Error(
      `this branch changes the app but commits no notes: add ${PENDING_DIR}/<branch>.md (see changelog/README.md)`,
    );
  }
  console.log('release:check: ok');
} catch (error) {
  console.error(`release:check: ${error instanceof Error ? error.message : error}`);
  process.exit(1);
}
