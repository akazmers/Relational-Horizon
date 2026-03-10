import type oracledb from 'oracledb';
import { RepoReader } from '@relational-horizon/core';
import type { SchemaSnapshot } from '@relational-horizon/core';

export interface IntrospectorConfig {
  schema?: string;
}

/**
 * High-level Oracle introspector.
 * Wraps RepoReader with connection lifecycle management.
 */
export class OracleIntrospector {
  constructor(
    private conn: oracledb.Connection,
    private config?: IntrospectorConfig,
  ) {}

  async introspect(): Promise<SchemaSnapshot> {
    const reader = new RepoReader(this.conn, { schema: this.config?.schema });
    return reader.snapshot();
  }
}
