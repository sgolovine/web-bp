import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const WORKFLOWS = resolve(import.meta.dirname, '../../../../.github/workflows');

/** How far the lines of a step's script are indented in the workflow files. */
const SCRIPT_INDENT = '          ';

export function readWorkflow(name: string): string {
  return readFileSync(resolve(WORKFLOWS, name), 'utf8');
}

/** Every multi-line script in a workflow: what follows each `run: |`, without its indent. */
function scriptsAfter(lines: readonly string[]): string[] {
  return lines.flatMap((line, index) => {
    if (line.trim() !== 'run: |') {
      return [];
    }
    const rest = lines.slice(index + 1);
    const end = rest.findIndex((next) => next !== '' && !next.startsWith(SCRIPT_INDENT));
    const script = rest.slice(0, end < 0 ? rest.length : end);
    return [`${script.map((next) => next.slice(SCRIPT_INDENT.length)).join('\n')}\n`];
  });
}

/** Every script a workflow runs, the one-line ones too. */
export function scriptsOf(workflow: string): string[] {
  const lines = workflow.split('\n');
  const oneLine = lines
    .map((line) => /^\s+(?:- )?run: (?!\|)(.+)$/.exec(line)?.[1])
    .filter((script) => script !== undefined);
  return [...scriptsAfter(lines), ...oneLine];
}

/** The script of the step with this name. */
export function stepScript(workflow: string, name: string): string {
  const lines = workflow.split('\n');
  const start = lines.findIndex((line) => line.trim() === `- name: ${name}`);
  const [script] = start < 0 ? [] : scriptsAfter(lines.slice(start));
  if (script === undefined) {
    throw new Error(`no step "${name}" with a script`);
  }
  return script;
}
