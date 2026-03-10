#!/usr/bin/env node

import { parseArgs } from 'node:util';
import { resolve } from 'node:path';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    dsn: { type: 'string', short: 'd' },
    user: { type: 'string', short: 'u' },
    password: { type: 'string', short: 'p' },
    schema: { type: 'string', short: 's', default: 'REPOS_MANAGER' },
    output: { type: 'string', short: 'o', default: './snapshot.json' },
    vcs: { type: 'string', default: 'git' },
    'repo-path': { type: 'string', default: './repo' },
    message: { type: 'string', short: 'm' },
    help: { type: 'boolean', short: 'h' },
  },
});

const command = positionals[0];

if (values.help || !command) {
  printHelp();
  process.exit(0);
}

async function main() {
  switch (command) {
    case 'introspect':
      await runIntrospect();
      break;
    case 'snapshot':
      await runSnapshot();
      break;
    case 'sync':
      await runSync();
      break;
    case 'diff':
      await runDiff();
      break;
    default:
      console.error(`Unknown command: ${command}`);
      printHelp();
      process.exit(1);
  }
}

async function getConnection() {
  const { OracleConnection } = await import('@relational-horizon/adapter-oracle');
  const dsn = values.dsn ?? process.env.RH_DSN ?? 'localhost:1521/ORCL';
  const user = values.user ?? process.env.RH_USER ?? 'REPOS_MANAGER';
  const password = values.password ?? process.env.RH_PASSWORD ?? '';

  const oracle = new OracleConnection({ user, password, connectString: dsn });
  return { oracle, conn: await oracle.connect() };
}

async function runIntrospect() {
  const { OracleIntrospector } = await import('@relational-horizon/adapter-oracle');
  const { oracle, conn } = await getConnection();

  try {
    const introspector = new OracleIntrospector(conn, { schema: values.schema });
    const snapshot = await introspector.introspect();

    console.log(`Modules:        ${snapshot.modules.length}`);
    console.log(`Functions:      ${snapshot.functions.length}`);
    console.log(`Networks:       ${snapshot.networks.length}`);
    console.log(`PL/SQL Modules: ${snapshot.plsqlModules.length}`);
    console.log(`Module Units:   ${snapshot.moduleUnits.length}`);
    console.log(`Text Entries:   ${snapshot.texts.length}`);
  } finally {
    await conn.close();
    await oracle.close();
  }
}

async function runSnapshot() {
  const { OracleIntrospector } = await import('@relational-horizon/adapter-oracle');
  const { saveSnapshot } = await import('@relational-horizon/core');
  const { oracle, conn } = await getConnection();

  try {
    const introspector = new OracleIntrospector(conn, { schema: values.schema });
    const snapshot = await introspector.introspect();
    const outputPath = resolve(values.output!);
    await saveSnapshot(snapshot, outputPath);
    console.log(`Snapshot saved to ${outputPath}`);
  } finally {
    await conn.close();
    await oracle.close();
  }
}

async function runSync() {
  const { OracleIntrospector } = await import('@relational-horizon/adapter-oracle');
  const { GitProvider, SvnProvider, exportToVcs } = await import('@relational-horizon/core');
  const { oracle, conn } = await getConnection();

  try {
    const introspector = new OracleIntrospector(conn, { schema: values.schema });
    const snapshot = await introspector.introspect();

    const vcsType = values.vcs ?? 'git';
    const vcs = vcsType === 'svn' ? new SvnProvider() : new GitProvider();
    const repoPath = resolve(values['repo-path']!);
    const message = values.message ?? `Snapshot ${snapshot.exportedAt}`;

    const commitRef = await exportToVcs(snapshot, repoPath, vcs, message);
    console.log(`Synced to ${vcsType} at ${repoPath}`);
    console.log(`Commit: ${commitRef}`);
  } finally {
    await conn.close();
    await oracle.close();
  }
}

async function runDiff() {
  const { loadSnapshot, diffSnapshots } = await import('@relational-horizon/core');
  const before = await loadSnapshot(positionals[1] ?? './snapshot-before.json');
  const after = await loadSnapshot(positionals[2] ?? './snapshot-after.json');
  const diff = diffSnapshots(before, after);

  if (!diff.hasChanges) {
    console.log('No changes detected.');
    return;
  }

  const { modules, functions, plsqlModules } = diff;
  if (modules.added.length) console.log(`Modules added:    ${modules.added.length}`);
  if (modules.removed.length) console.log(`Modules removed:  ${modules.removed.length}`);
  if (modules.modified.length) console.log(`Modules modified: ${modules.modified.length}`);
  if (functions.added.length) console.log(`Functions added:    ${functions.added.length}`);
  if (functions.removed.length) console.log(`Functions removed:  ${functions.removed.length}`);
  if (functions.modified.length) console.log(`Functions modified: ${functions.modified.length}`);
  if (plsqlModules.added.length) console.log(`PL/SQL added:    ${plsqlModules.added.length}`);
  if (plsqlModules.removed.length) console.log(`PL/SQL removed:  ${plsqlModules.removed.length}`);
  if (plsqlModules.modified.length) console.log(`PL/SQL modified: ${plsqlModules.modified.length}`);
}

function printHelp() {
  console.log(`
Relational Horizon CLI

Usage: rh <command> [options]

Commands:
  introspect    Read Designer repository and show summary
  snapshot      Export Designer repository to JSON file
  sync          Snapshot + commit to Git/SVN
  diff <a> <b>  Compare two snapshot JSON files

Options:
  -d, --dsn <string>        Oracle connection string (default: localhost:1521/ORCL)
  -u, --user <string>       Database user (default: REPOS_MANAGER)
  -p, --password <string>   Database password (or set RH_PASSWORD env)
  -s, --schema <string>     Repository schema (default: REPOS_MANAGER)
  -o, --output <path>       Output file for snapshot (default: ./snapshot.json)
      --vcs <git|svn>       VCS provider for sync (default: git)
      --repo-path <path>    VCS repository path (default: ./repo)
  -m, --message <string>    Commit message for sync
  -h, --help                Show this help
`);
}

main().catch(err => {
  console.error(err.message ?? err);
  process.exit(1);
});
