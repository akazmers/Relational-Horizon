import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { VcsProvider, VcsLogEntry, VcsFileStatus } from './vcs-provider.js';

const exec = promisify(execFile);

/**
 * SVN implementation of VcsProvider.
 * Uses svn CLI commands (requires svn to be installed on the system).
 */
export class SvnProvider implements VcsProvider {
  readonly name = 'svn';
  private repoPath = '';

  async init(repoPath: string): Promise<void> {
    this.repoPath = repoPath;
    try {
      await this.svn('info');
    } catch {
      throw new Error(
        `${repoPath} is not an SVN working copy. Run 'svn checkout <url> ${repoPath}' first.`
      );
    }
  }

  async commit(message: string): Promise<string> {
    await this.svn('add', '--force', '.');
    const { stdout } = await this.svn('commit', '-m', message);
    const match = stdout.match(/Committed revision (\d+)/);
    return match ? match[1] : 'no-changes';
  }

  async log(limit = 20): Promise<VcsLogEntry[]> {
    try {
      const { stdout } = await this.svn('log', '--limit', String(limit), '--xml');
      return this.parseXmlLog(stdout);
    } catch {
      return [];
    }
  }

  async diff(fromRef?: string, toRef?: string): Promise<string> {
    const args = ['diff'];
    if (fromRef && toRef) {
      args.push('-r', `${fromRef}:${toRef}`);
    } else if (fromRef) {
      args.push('-r', fromRef);
    }
    const { stdout } = await this.svn(...args);
    return stdout;
  }

  async branch(name: string): Promise<void> {
    throw new Error('SVN branching requires repository URL configuration (svn copy). Not yet implemented.');
  }

  async checkout(ref: string): Promise<void> {
    await this.svn('update', '-r', ref);
  }

  async status(): Promise<VcsFileStatus[]> {
    const { stdout } = await this.svn('status');
    const files: VcsFileStatus[] = [];
    for (const line of stdout.split('\n').filter(Boolean)) {
      const code = line[0];
      const path = line.slice(8).trim();
      if (!path) continue;
      switch (code) {
        case 'A': files.push({ path, status: 'added' }); break;
        case 'M': files.push({ path, status: 'modified' }); break;
        case 'D': files.push({ path, status: 'deleted' }); break;
        case '?': files.push({ path, status: 'untracked' }); break;
      }
    }
    return files;
  }

  private async svn(...args: string[]): Promise<{ stdout: string; stderr: string }> {
    return exec('svn', args, { cwd: this.repoPath });
  }

  private parseXmlLog(xml: string): VcsLogEntry[] {
    const entries: VcsLogEntry[] = [];
    const logEntryRegex = /<logentry\s+revision="(\d+)">([\s\S]*?)<\/logentry>/g;
    let match;
    while ((match = logEntryRegex.exec(xml)) !== null) {
      const rev = match[1];
      const body = match[2];
      const author = body.match(/<author>(.*?)<\/author>/)?.[1] ?? '';
      const date = body.match(/<date>(.*?)<\/date>/)?.[1] ?? '';
      const msg = body.match(/<msg>([\s\S]*?)<\/msg>/)?.[1]?.trim() ?? '';
      entries.push({ ref: rev, message: msg, author, date });
    }
    return entries;
  }
}
