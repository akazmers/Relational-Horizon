/**
 * Abstract VCS provider interface.
 * Implementations: GitProvider, SvnProvider.
 * Switching VCS requires only a config change -- zero code changes elsewhere.
 */

export interface VcsLogEntry {
  ref: string;
  message: string;
  author: string;
  date: string;
}

export interface VcsFileStatus {
  path: string;
  status: 'added' | 'modified' | 'deleted' | 'untracked';
}

export interface VcsProvider {
  readonly name: string;

  init(repoPath: string): Promise<void>;
  commit(message: string): Promise<string>;
  log(limit?: number): Promise<VcsLogEntry[]>;
  diff(fromRef?: string, toRef?: string): Promise<string>;
  branch(name: string): Promise<void>;
  checkout(ref: string): Promise<void>;
  status(): Promise<VcsFileStatus[]>;
}
