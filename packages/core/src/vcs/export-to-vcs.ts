import { writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { SchemaSnapshot, TextEntry } from '../schema/types.js';
import type { VcsProvider } from './vcs-provider.js';

function safeName(name: string): string {
  return name.replace(/[^\w\-. ]/g, '_').trim() || 'unnamed';
}

function assembleText(texts: TextEntry[], ref: number): string {
  return texts
    .filter(t => t.txtRef === ref)
    .sort((a, b) => a.txtSeq - b.txtSeq)
    .map(t => t.txtText)
    .join('\n');
}

/**
 * Exports a SchemaSnapshot to structured files and commits to VCS.
 */
export async function exportToVcs(
  snapshot: SchemaSnapshot,
  repoPath: string,
  vcs: VcsProvider,
  commitMessage?: string,
): Promise<string> {
  await vcs.init(repoPath);

  // Functions
  for (const fn of snapshot.functions) {
    const dir = join(repoPath, 'functions');
    await mkdir(dir, { recursive: true });
    const filePath = join(dir, `${safeName(fn.name)}.json`);
    await writeFile(filePath, JSON.stringify(fn, null, 2), 'utf-8');
  }

  // Modules
  for (const mod of snapshot.modules) {
    const dir = join(repoPath, 'modules', safeName(mod.name));
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'module.json'), JSON.stringify(mod, null, 2), 'utf-8');
  }

  // PL/SQL
  for (const plsql of snapshot.plsqlModules) {
    const dir = join(repoPath, 'plsql', safeName(plsql.name));
    await mkdir(dir, { recursive: true });

    const source = assembleText(snapshot.texts, plsql.irid);
    const ext = getPlsqlExtension(plsql.plsqlModuleType);
    const filePath = join(dir, `${safeName(plsql.name)}${ext}`);

    if (source) {
      await writeFile(filePath, source, 'utf-8');
    } else {
      await writeFile(filePath, `-- No source in repository for ${plsql.name}\n`, 'utf-8');
    }

    await writeFile(join(dir, 'metadata.json'), JSON.stringify(plsql, null, 2), 'utf-8');
  }

  // Networks
  if (snapshot.networks.length > 0) {
    const dir = join(repoPath, 'networks');
    await mkdir(dir, { recursive: true });
    await writeFile(
      join(dir, 'module_network.json'),
      JSON.stringify(snapshot.networks, null, 2),
      'utf-8',
    );
  }

  // Snapshot metadata
  await writeFile(
    join(repoPath, 'snapshot.json'),
    JSON.stringify({
      exportedAt: snapshot.exportedAt,
      adapterName: snapshot.adapterName,
      snapshotVersion: snapshot.snapshotVersion,
      counts: {
        modules: snapshot.modules.length,
        functions: snapshot.functions.length,
        networks: snapshot.networks.length,
        plsqlModules: snapshot.plsqlModules.length,
        moduleUnits: snapshot.moduleUnits.length,
      },
    }, null, 2),
    'utf-8',
  );

  const message = commitMessage ?? `Snapshot ${snapshot.exportedAt}`;
  return vcs.commit(message);
}

function getPlsqlExtension(moduleType: string | null): string {
  if (!moduleType) return '.sql';
  const t = moduleType.toUpperCase();
  if (t.includes('PACKAGE') && t.includes('BODY')) return '.pkb';
  if (t.includes('PACKAGE')) return '.pks';
  return '.sql';
}
