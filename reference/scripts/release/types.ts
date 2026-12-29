export type Bump = 'major' | 'minor' | 'patch';

/** One line of `git log`: the short hash and the subject. */
export interface Commit {
  readonly hash: string;
  readonly subject: string;
}
