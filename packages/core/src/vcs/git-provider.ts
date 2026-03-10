import type { VcsProvider, VcsLogEntry, VcsFileStatus } from './vcs-provider.js';

/**
 * Git implementation of VcsProvider.
 * Uses simple-git for all operations.
 * Install: npm install simple-git
 */
export class GitProvider implements VcsProvider {
  readonly name = 'git';
  private git: any;
  private repoPath = '';

  async init(repoPath: string): Promise<void> {
    this.repoPath = repoPath;
    const { simpleGit } = await import('simple-git');
    this.git = simpleGit(repoPath);

    const isRepo = await this.git.checkIsRepo();
    if (!isRepo) {
      await this.git.init();
    }
  }

  async commit(message: string): Promise<string> {
    await this.git.add('.');
    const result = await this.git.commit(message);
    return result.commit || 'no-changes';
  }

  async log(limit = 20): Promise<VcsLogEntry[]> {
    try {
      const logResult = await this.git.log({ maxCount: limit });
      return logResult.all.map((entry: any) => ({
        ref: entry.hash,
        message: entry.message,
        author: entry.author_name,
        date: entry.date,
      }));
    } catch {
      return [];
    }
  }

  async diff(fromRef?: string, toRef?: string): Promise<string> {
    if (fromRef && toRef) {
      return this.git.diff([fromRef, toRef]);
    }
    if (fromRef) {
      return this.git.diff([fromRef]);
    }
    return this.git.diff();
  }

  async branch(name: string): Promise<void> {
    await this.git.checkoutLocalBranch(name);
  }

  async checkout(ref: string): Promise<void> {
    await this.git.checkout(ref);
  }

  async status(): Promise<VcsFileStatus[]> {
    const st = await this.git.status();
    const files: VcsFileStatus[] = [];
    for (const f of st.created) files.push({ path: f, status: 'added' });
    for (const f of st.modified) files.push({ path: f, status: 'modified' });
    for (const f of st.deleted) files.push({ path: f, status: 'deleted' });
    for (const f of st.not_added) files.push({ path: f, status: 'untracked' });
    return files;
  }
}
