import type { SchemaSnapshot, DesignerModule, BusinessFunction, PlsqlModule } from '../schema/types.js';

export interface SnapshotDiff {
  modules: EntityDiff<DesignerModule>;
  functions: EntityDiff<BusinessFunction>;
  plsqlModules: EntityDiff<PlsqlModule>;
  hasChanges: boolean;
}

export interface EntityDiff<T> {
  added: T[];
  removed: T[];
  modified: Array<{ before: T; after: T }>;
}

function diffByIrid<T extends { irid: number; ivid: number }>(
  before: T[],
  after: T[],
): EntityDiff<T> {
  const beforeMap = new Map(before.map(e => [e.irid, e]));
  const afterMap = new Map(after.map(e => [e.irid, e]));

  const added = after.filter(e => !beforeMap.has(e.irid));
  const removed = before.filter(e => !afterMap.has(e.irid));
  const modified: Array<{ before: T; after: T }> = [];

  for (const [irid, afterItem] of afterMap) {
    const beforeItem = beforeMap.get(irid);
    if (beforeItem && beforeItem.ivid !== afterItem.ivid) {
      modified.push({ before: beforeItem, after: afterItem });
    }
  }

  return { added, removed, modified };
}

export function diffSnapshots(before: SchemaSnapshot, after: SchemaSnapshot): SnapshotDiff {
  const modules = diffByIrid(before.modules, after.modules);
  const functions = diffByIrid(before.functions, after.functions);
  const plsqlModules = diffByIrid(before.plsqlModules, after.plsqlModules);

  const hasChanges =
    modules.added.length > 0 || modules.removed.length > 0 || modules.modified.length > 0 ||
    functions.added.length > 0 || functions.removed.length > 0 || functions.modified.length > 0 ||
    plsqlModules.added.length > 0 || plsqlModules.removed.length > 0 || plsqlModules.modified.length > 0;

  return { modules, functions, plsqlModules, hasChanges };
}
