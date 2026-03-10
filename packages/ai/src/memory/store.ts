import Database from 'better-sqlite3';
import { randomUUID } from 'node:crypto';
import type { Memory, MemoryType, RecallOptions, MemoryStats } from './types.js';

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS memories (
  id TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('episodic','semantic','procedural','working')),
  title TEXT,
  tags TEXT DEFAULT '[]',
  context TEXT,
  importance REAL DEFAULT 0.5,
  embedding TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  accessed_at TEXT NOT NULL,
  access_count INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_memories_type ON memories(type);
CREATE INDEX IF NOT EXISTS idx_memories_context ON memories(context);
CREATE INDEX IF NOT EXISTS idx_memories_importance ON memories(importance);
`;

/**
 * SQLite-based persistent memory store for AI agents.
 * Inspired by agent-memory-mcp architecture.
 */
export class MemoryStore {
  private db: Database.Database;

  constructor(dbPath: string) {
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('synchronous = NORMAL');
    this.db.exec(SCHEMA_SQL);
  }

  store(params: {
    content: string;
    type?: MemoryType;
    title?: string;
    tags?: string[];
    context?: string;
    importance?: number;
  }): Memory {
    const now = new Date().toISOString();
    const memory: Memory = {
      id: randomUUID(),
      content: params.content,
      type: params.type ?? 'semantic',
      title: params.title,
      tags: params.tags ?? [],
      context: params.context,
      importance: params.importance ?? 0.5,
      createdAt: now,
      updatedAt: now,
      accessedAt: now,
      accessCount: 0,
    };

    this.db.prepare(`
      INSERT INTO memories (id, content, type, title, tags, context, importance, created_at, updated_at, accessed_at, access_count)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      memory.id, memory.content, memory.type, memory.title ?? null,
      JSON.stringify(memory.tags), memory.context ?? null,
      memory.importance, memory.createdAt, memory.updatedAt,
      memory.accessedAt, memory.accessCount,
    );

    return memory;
  }

  recall(opts: RecallOptions): Memory[] {
    let sql = 'SELECT * FROM memories WHERE 1=1';
    const params: any[] = [];

    if (opts.type) {
      sql += ' AND type = ?';
      params.push(opts.type);
    }
    if (opts.context) {
      sql += ' AND context = ?';
      params.push(opts.context);
    }
    if (opts.tags && opts.tags.length > 0) {
      for (const tag of opts.tags) {
        sql += ' AND tags LIKE ?';
        params.push(`%"${tag}"%`);
      }
    }

    sql += ' ORDER BY importance DESC, updated_at DESC';
    sql += ` LIMIT ${opts.limit ?? 10}`;

    const rows = this.db.prepare(sql).all(...params) as any[];
    const memories = rows.map(r => this.rowToMemory(r));

    // async-style access tracking
    const ids = memories.map(m => m.id);
    if (ids.length > 0) {
      const now = new Date().toISOString();
      const placeholders = ids.map(() => '?').join(',');
      this.db.prepare(
        `UPDATE memories SET accessed_at = ?, access_count = access_count + 1 WHERE id IN (${placeholders})`
      ).run(now, ...ids);
    }

    return memories;
  }

  list(type?: MemoryType, limit = 20): Memory[] {
    let sql = 'SELECT * FROM memories';
    const params: any[] = [];
    if (type) {
      sql += ' WHERE type = ?';
      params.push(type);
    }
    sql += ' ORDER BY updated_at DESC LIMIT ?';
    params.push(limit);
    return (this.db.prepare(sql).all(...params) as any[]).map(r => this.rowToMemory(r));
  }

  delete(id: string): boolean {
    const result = this.db.prepare('DELETE FROM memories WHERE id = ?').run(id);
    return result.changes > 0;
  }

  stats(): MemoryStats {
    const rows = this.db.prepare(
      'SELECT type, COUNT(*) as cnt FROM memories GROUP BY type'
    ).all() as Array<{ type: string; cnt: number }>;

    const byType: Record<string, number> = { episodic: 0, semantic: 0, procedural: 0, working: 0 };
    let total = 0;
    for (const row of rows) {
      byType[row.type] = row.cnt;
      total += row.cnt;
    }
    return { total, byType: byType as Record<MemoryType, number> };
  }

  close(): void {
    this.db.close();
  }

  private rowToMemory(row: any): Memory {
    return {
      id: row.id,
      content: row.content,
      type: row.type as MemoryType,
      title: row.title ?? undefined,
      tags: JSON.parse(row.tags ?? '[]'),
      context: row.context ?? undefined,
      importance: row.importance,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      accessedAt: row.accessed_at,
      accessCount: row.access_count,
    };
  }
}
