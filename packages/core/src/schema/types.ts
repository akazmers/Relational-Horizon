/**
 * Core domain types for Relational Horizon.
 * These mirror Oracle Designer concepts but are database-agnostic.
 */

export interface DesignerModule {
  irid: number;
  ivid: number;
  name: string;
  parentIvid: number | null;
  moduleType: string | null;
  plsqlModuleType: string | null;
  shortName: string | null;
  implementationName: string | null;
  topLevelFlag: string | null;
  dateCreated: Date | null;
  dateChanged: Date | null;
}

export interface BusinessFunction {
  irid: number;
  ivid: number;
  name: string;
  parentIvid: number | null;
  functionReference: number | null;
  applicationSystemReference: number | null;
  dateCreated: Date | null;
  dateChanged: Date | null;
}

export interface ModuleNetworkEdge {
  irid: number;
  parentModuleReference: number;
  childModuleReference: number;
  calledSequence: number | null;
  method: string | null;
}

export interface PlsqlModule {
  irid: number;
  ivid: number;
  name: string;
  plsqlModuleType: string | null;
  moduleType: string | null;
  parentIvid: number | null;
  sourcePathname: string | null;
  dateCreated: Date | null;
  dateChanged: Date | null;
}

export interface ModuleUnit {
  irid: number;
  ivid: number;
  name: string;
  generalModuleReference: number | null;
  moduleUnitSubtype: string | null;
  parentIvid: number | null;
}

export interface TextEntry {
  txtRef: number;
  txtSeq: number;
  txtText: string;
  txtType: string | null;
  elementTypeFor: string | null;
}

export interface SchemaSnapshot {
  modules: DesignerModule[];
  functions: BusinessFunction[];
  networks: ModuleNetworkEdge[];
  plsqlModules: PlsqlModule[];
  moduleUnits: ModuleUnit[];
  texts: TextEntry[];
  exportedAt: string;
  adapterName: string;
  snapshotVersion: number;
}
