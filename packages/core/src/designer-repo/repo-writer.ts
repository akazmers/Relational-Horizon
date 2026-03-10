import type OracleDB from 'oracledb';
import { REPO_SCHEMA } from './repo-types.js';

const ALLOWED_TABLES = new Set([
  'CI_MODULES', 'CI_APP_SYS_FUNCTIONS', 'CI_APP_SYS_MODULES',
  'CI_MODULE_NETWORKS', 'CI_MODULE_UNITS',
  'CI_PLSQL_MODULES', 'CI_PLSQL_MOD_IMPLEMENTATIONS', 'CDI_TEXT',
]);

const SAFE_IDENTIFIER = /^[A-Z_][A-Z0-9_]*$/;

function validateIdentifier(name: string, label: string): void {
  if (!SAFE_IDENTIFIER.test(name)) {
    throw new Error(`Invalid ${label}: ${name}`);
  }
}

export interface MergeRequest {
  id: string;
  description: string;
  changes: MergeChange[];
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface MergeChange {
  table: string;
  operation: 'INSERT' | 'UPDATE' | 'DELETE';
  irid?: number;
  data: Record<string, unknown>;
  previousData?: Record<string, unknown>;
}

/**
 * Writes approved changes back to Oracle Designer repository.
 * Only executes changes from approved MergeRequests.
 */
export class RepoWriter {
  private schema: string;

  constructor(
    private conn: OracleDB.Connection,
    schema?: string,
  ) {
    this.schema = schema ?? REPO_SCHEMA;
  }

  async applyMergeRequest(mr: MergeRequest): Promise<void> {
    if (mr.status !== 'approved') {
      throw new Error(`MergeRequest ${mr.id} is not approved (status: ${mr.status})`);
    }

    for (const change of mr.changes) {
      switch (change.operation) {
        case 'INSERT':
          await this.executeInsert(change);
          break;
        case 'UPDATE':
          await this.executeUpdate(change);
          break;
        case 'DELETE':
          await this.executeDelete(change);
          break;
      }
    }

    await this.conn.commit();
  }

  private validateTable(table: string): void {
    if (!ALLOWED_TABLES.has(table)) {
      throw new Error(`Table '${table}' is not in the allowed list`);
    }
  }

  private async executeInsert(change: MergeChange): Promise<void> {
    this.validateTable(change.table);
    const cols = Object.keys(change.data);
    cols.forEach(c => validateIdentifier(c, 'column name'));
    const placeholders = cols.map((_, i) => `:v${i}`);
    const sql = `INSERT INTO ${this.schema}.${change.table} (${cols.join(', ')}) VALUES (${placeholders.join(', ')})`;
    const binds: Record<string, unknown> = {};
    cols.forEach((col, i) => { binds[`v${i}`] = change.data[col]; });
    await this.conn.execute(sql, binds);
  }

  private async executeUpdate(change: MergeChange): Promise<void> {
    if (!change.irid) throw new Error('UPDATE requires irid');
    this.validateTable(change.table);
    const cols = Object.keys(change.data).filter(c => c !== 'IRID');
    cols.forEach(c => validateIdentifier(c, 'column name'));
    const sets = cols.map((col, i) => `${col} = :v${i}`);
    const sql = `UPDATE ${this.schema}.${change.table} SET ${sets.join(', ')} WHERE IRID = :irid`;
    const binds: Record<string, unknown> = { irid: change.irid };
    cols.forEach((col, i) => { binds[`v${i}`] = change.data[col]; });
    await this.conn.execute(sql, binds);
  }

  private async executeDelete(change: MergeChange): Promise<void> {
    if (!change.irid) throw new Error('DELETE requires irid');
    this.validateTable(change.table);
    const sql = `DELETE FROM ${this.schema}.${change.table} WHERE IRID = :irid`;
    await this.conn.execute(sql, { irid: change.irid });
  }
}
