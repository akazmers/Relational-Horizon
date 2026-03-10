/**
 * Raw database row types mapping directly to REPOS_MANAGER CI_* tables.
 * Column names match the Oracle Designer repository schema.
 */

export interface CiModulesRow {
  IRID: number;
  IVID: number;
  NAME: string | null;
  PARENT_IVID: number | null;
  MODULE_TYPE: string | null;
  PLSQL_MODULE_TYPE: string | null;
  SHORT_NAME: string | null;
  IMPLEMENTATION_NAME: string | null;
  TOP_LEVEL_FLAG: string | null;
  DATE_CREATED: Date | null;
  DATE_CHANGED: Date | null;
}

export interface CiAppSysFunctionsRow {
  IRID: number;
  IVID: number;
  NAME_IN_CONTEXT: string | null;
  PARENT_IVID: number | null;
  FUNCTION_REFERENCE: number | null;
  APPLICATION_SYSTEM_REFERENCE: number | null;
  DATE_CREATED: Date | null;
  DATE_CHANGED: Date | null;
}

export interface CiModuleNetworksRow {
  IRID: number;
  PARENT_MODULE_REFERENCE: number | null;
  CHILD_MODULE_REFERENCE: number | null;
  CALLED_SEQUENCE: number | null;
  METHOD: string | null;
}

export interface CiPlsqlModulesRow {
  IRID: number;
  IVID: number;
  NAME: string | null;
  PLSQL_MODULE_TYPE: string | null;
  MODULE_TYPE: string | null;
  PARENT_IVID: number | null;
  SOURCE_PATHNAME: string | null;
  DATE_CREATED: Date | null;
  DATE_CHANGED: Date | null;
}

export interface CiModuleUnitsRow {
  IRID: number;
  IVID: number;
  NAME: string | null;
  GENERAL_MODULE_REFERENCE: number | null;
  MODULE_UNIT_SUBTYPE: string | null;
  PARENT_IVID: number | null;
}

export interface CdiTextRow {
  TXT_REF: number;
  TXT_SEQ: number;
  TXT_TEXT: string | null;
  TXT_TYPE: string | null;
  ELEMENT_TYPE_FOR: string | null;
}

export const REPO_SCHEMA = 'REPOS_MANAGER';

export const LATEST_VERSION_CTE = (table: string, schema: string = REPO_SCHEMA) =>
  `WITH latest AS (SELECT IRID, MAX(IVID) AS IVID FROM ${schema}.${table} GROUP BY IRID)`;
