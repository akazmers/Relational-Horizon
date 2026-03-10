import type OracleDB from 'oracledb';
import type {
  DesignerModule, BusinessFunction, ModuleNetworkEdge,
  PlsqlModule, ModuleUnit, TextEntry, SchemaSnapshot,
} from '../schema/types.js';
import { REPO_SCHEMA, LATEST_VERSION_CTE } from './repo-types.js';

const OUT_FORMAT_OBJECT = 4002;

export interface RepoReaderConfig {
  schema?: string;
}

/**
 * Reads from Oracle Designer repository (REPOS_MANAGER).
 * Always fetches the latest version (MAX(IVID) per IRID).
 */
export class RepoReader {
  private schema: string;

  constructor(
    private conn: OracleDB.Connection,
    config?: RepoReaderConfig,
  ) {
    this.schema = config?.schema ?? REPO_SCHEMA;
  }

  async readModules(): Promise<DesignerModule[]> {
    const sql = `
      ${LATEST_VERSION_CTE('CI_MODULES', this.schema)}
      SELECT m.IRID, m.IVID, m.NAME, m.PARENT_IVID, m.MODULE_TYPE,
             m.PLSQL_MODULE_TYPE, m.SHORT_NAME, m.IMPLEMENTATION_NAME,
             m.TOP_LEVEL_FLAG, m.DATE_CREATED, m.DATE_CHANGED
        FROM ${this.schema}.CI_MODULES m
        JOIN latest l ON m.IRID = l.IRID AND m.IVID = l.IVID
       ORDER BY m.NAME`;
    const result = await this.conn.execute(sql, [], { outFormat: OUT_FORMAT_OBJECT });
    return (result.rows as any[])?.map(r => ({
      irid: r.IRID,
      ivid: r.IVID,
      name: r.NAME ?? '',
      parentIvid: r.PARENT_IVID,
      moduleType: r.MODULE_TYPE,
      plsqlModuleType: r.PLSQL_MODULE_TYPE,
      shortName: r.SHORT_NAME,
      implementationName: r.IMPLEMENTATION_NAME,
      topLevelFlag: r.TOP_LEVEL_FLAG,
      dateCreated: r.DATE_CREATED,
      dateChanged: r.DATE_CHANGED,
    })) ?? [];
  }

  async readFunctions(): Promise<BusinessFunction[]> {
    const sql = `
      ${LATEST_VERSION_CTE('CI_APP_SYS_FUNCTIONS', this.schema)}
      SELECT f.IRID, f.IVID, f.NAME_IN_CONTEXT, f.PARENT_IVID,
             f.FUNCTION_REFERENCE, f.APPLICATION_SYSTEM_REFERENCE,
             f.DATE_CREATED, f.DATE_CHANGED
        FROM ${this.schema}.CI_APP_SYS_FUNCTIONS f
        JOIN latest l ON f.IRID = l.IRID AND f.IVID = l.IVID
       ORDER BY f.NAME_IN_CONTEXT`;
    const result = await this.conn.execute(sql, [], { outFormat: OUT_FORMAT_OBJECT });
    return (result.rows as any[])?.map(r => ({
      irid: r.IRID,
      ivid: r.IVID,
      name: r.NAME_IN_CONTEXT ?? '',
      parentIvid: r.PARENT_IVID,
      functionReference: r.FUNCTION_REFERENCE,
      applicationSystemReference: r.APPLICATION_SYSTEM_REFERENCE,
      dateCreated: r.DATE_CREATED,
      dateChanged: r.DATE_CHANGED,
    })) ?? [];
  }

  async readNetworks(): Promise<ModuleNetworkEdge[]> {
    const sql = `
      SELECT IRID, PARENT_MODULE_REFERENCE, CHILD_MODULE_REFERENCE,
             CALLED_SEQUENCE, METHOD
        FROM ${this.schema}.CI_MODULE_NETWORKS
       ORDER BY PARENT_MODULE_REFERENCE, CALLED_SEQUENCE`;
    const result = await this.conn.execute(sql, [], { outFormat: OUT_FORMAT_OBJECT });
    return (result.rows as any[])?.map(r => ({
      irid: r.IRID,
      parentModuleReference: r.PARENT_MODULE_REFERENCE,
      childModuleReference: r.CHILD_MODULE_REFERENCE,
      calledSequence: r.CALLED_SEQUENCE,
      method: r.METHOD,
    })) ?? [];
  }

  async readPlsqlModules(): Promise<PlsqlModule[]> {
    const sql = `
      ${LATEST_VERSION_CTE('CI_PLSQL_MODULES', this.schema)}
      SELECT p.IRID, p.IVID, p.NAME, p.PLSQL_MODULE_TYPE, p.MODULE_TYPE,
             p.PARENT_IVID, p.SOURCE_PATHNAME, p.DATE_CREATED, p.DATE_CHANGED
        FROM ${this.schema}.CI_PLSQL_MODULES p
        JOIN latest l ON p.IRID = l.IRID AND p.IVID = l.IVID
       ORDER BY p.NAME`;
    const result = await this.conn.execute(sql, [], { outFormat: OUT_FORMAT_OBJECT });
    return (result.rows as any[])?.map(r => ({
      irid: r.IRID,
      ivid: r.IVID,
      name: r.NAME ?? '',
      plsqlModuleType: r.PLSQL_MODULE_TYPE,
      moduleType: r.MODULE_TYPE,
      parentIvid: r.PARENT_IVID,
      sourcePathname: r.SOURCE_PATHNAME,
      dateCreated: r.DATE_CREATED,
      dateChanged: r.DATE_CHANGED,
    })) ?? [];
  }

  async readModuleUnits(): Promise<ModuleUnit[]> {
    const sql = `
      ${LATEST_VERSION_CTE('CI_MODULE_UNITS', this.schema)}
      SELECT u.IRID, u.IVID, u.NAME, u.GENERAL_MODULE_REFERENCE,
             u.MODULE_UNIT_SUBTYPE, u.PARENT_IVID
        FROM ${this.schema}.CI_MODULE_UNITS u
        JOIN latest l ON u.IRID = l.IRID AND u.IVID = l.IVID
       ORDER BY u.NAME`;
    const result = await this.conn.execute(sql, [], { outFormat: OUT_FORMAT_OBJECT });
    return (result.rows as any[])?.map(r => ({
      irid: r.IRID,
      ivid: r.IVID,
      name: r.NAME ?? '',
      generalModuleReference: r.GENERAL_MODULE_REFERENCE,
      moduleUnitSubtype: r.MODULE_UNIT_SUBTYPE,
      parentIvid: r.PARENT_IVID,
    })) ?? [];
  }

  async readTexts(refs?: number[]): Promise<TextEntry[]> {
    let sql = `SELECT TXT_REF, TXT_SEQ, TXT_TEXT, TXT_TYPE, ELEMENT_TYPE_FOR
                 FROM ${this.schema}.CDI_TEXT`;
    const binds: Record<string, any> = {};
    if (refs && refs.length > 0) {
      sql += ` WHERE TXT_REF IN (${refs.map((_, i) => `:r${i}`).join(',')})`;
      refs.forEach((r, i) => { binds[`r${i}`] = r; });
    }
    sql += ' ORDER BY TXT_REF, TXT_SEQ';
    const result = await this.conn.execute(sql, binds, { outFormat: OUT_FORMAT_OBJECT });
    return (result.rows as any[])?.map(r => ({
      txtRef: r.TXT_REF,
      txtSeq: r.TXT_SEQ,
      txtText: r.TXT_TEXT ?? '',
      txtType: r.TXT_TYPE,
      elementTypeFor: r.ELEMENT_TYPE_FOR,
    })) ?? [];
  }

  async snapshot(): Promise<SchemaSnapshot> {
    const [modules, functions, networks, plsqlModules, moduleUnits, texts] =
      await Promise.all([
        this.readModules(),
        this.readFunctions(),
        this.readNetworks(),
        this.readPlsqlModules(),
        this.readModuleUnits(),
        this.readTexts(),
      ]);

    return {
      modules,
      functions,
      networks,
      plsqlModules,
      moduleUnits,
      texts,
      exportedAt: new Date().toISOString(),
      adapterName: 'oracle',
      snapshotVersion: 1,
    };
  }
}
