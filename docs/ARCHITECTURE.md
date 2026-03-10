# Relational Horizon -- Architecture

## Overview

Relational Horizon is an open-source, AI-driven replacement for Oracle Designer 10g. The existing Oracle Designer repository database (REPOS_MANAGER schema) remains the single source of truth. We build a modern web UI, API, AI layer, and VCS sync on top.

**Core principles:**

- **Metadata-first**: the Designer DB is the source of truth; all other layers derive from it
- **Adapter pattern**: Oracle is the first adapter; the system is designed to support any database
- **AI-native**: all code generation and modifications flow through AI with human approval
- **VCS-agnostic**: abstract version control interface supports Git, SVN, or any future VCS

---

## System Architecture

```mermaid
graph TD
    subgraph ui [Frontend - React/Next.js]
        ERD[ERD / Entity Modeler]
        FHD[Function Hierarchy]
        MND[Module Network Diagram]
        DFD[Dataflow Diagram]
        PLSQL[PL/SQL Editor]
        DASH[Dashboard / Browser]
    end
    subgraph api [Backend - NestJS]
        Core[Core Engine]
        AI[AI Agent + MCP Memory]
        Merge[Merge / Approve Engine]
    end
    subgraph vcs [Version Control Sync]
        VCSEngine[VCS Engine - abstract]
        GitBack[Git Backend]
        SvnBack[SVN Backend]
    end
    subgraph adapter [Database Adapter Layer]
        ORA[Oracle Adapter - REPOS_MANAGER]
        META[Local Metadata Cache - JSON/SQLite]
    end
    subgraph db [Oracle Designer Repository]
        CIDB["CI_* / CDI_* tables"]
    end
    subgraph ext [External Low-Code]
        TJ[ToolJet / Appsmith]
    end
    ERD --> Core
    FHD --> Core
    MND --> Core
    DFD --> Core
    PLSQL --> Core
    Core --> AI
    Core --> Merge
    Merge --> ORA
    Merge --> VCSEngine
    VCSEngine --> GitBack
    VCSEngine --> SvnBack
    ORA --> CIDB
    ORA --> META
    TJ -->|"Oracle DB direct"| CIDB
```

---

## Layer Details

### 1. Frontend (React / Next.js)

Visual tools that replicate Oracle Designer's functionality in a modern web browser:

| Tool | Designer Equivalent | Technology |
|------|-------------------|------------|
| ERD / Entity Modeler | Entity Relationship Diagrammer | React Flow |
| Function Hierarchy | Function Hierarchy Diagrammer | React Flow |
| Module Network Diagram | Module Network Diagrammer | React Flow |
| Dataflow Diagram | Dataflow Diagrammer | React Flow |
| PL/SQL Editor | Design Editor (program units) | Monaco Editor + AI |
| Dashboard / Browser | Repository Object Navigator | Tree view |

### 2. Backend (NestJS)

Three core services:

- **Core Engine**: reads/writes Designer DB, manages metadata, serves API
- **AI Agent + MCP Memory**: persistent AI context across sessions, PL/SQL generation
- **Merge / Approve Engine**: review queue for AI-proposed and manual changes

### 3. Version Control Sync

Abstract VCS interface that enables exporting Designer DB state to any version control system.

```mermaid
flowchart LR
    DB["Designer DB (CI_*)"] -->|"rh snapshot"| Snap[SchemaSnapshot JSON]
    Snap -->|"export-to-vcs"| Files[Structured Files]
    Files -->|"vcs-provider.commit()"| VCS["Git / SVN repo"]
```

**File structure in VCS:**

```
repo/
  functions/
    <AppSystem>/
      <FunctionName>.json
  modules/
    <ModuleName>/
      module.json
  plsql/
    <ModuleName>/
      <ProgramUnit>.pks
      <ProgramUnit>.pkb
      <Procedure>.sql
  networks/
    module_network.json
  snapshot.json
```

**Abstract provider interface:**

```typescript
interface VcsProvider {
  init(repoPath: string): Promise<void>;
  commit(message: string): Promise<string>;
  log(limit?: number): Promise<VcsLogEntry[]>;
  diff(fromRef?: string, toRef?: string): Promise<string>;
  branch(name: string): Promise<void>;
  checkout(ref: string): Promise<void>;
  status(): Promise<VcsFileStatus[]>;
}
```

Switching between Git and SVN requires only a configuration change -- zero code changes.

### 4. Database Adapter Layer

- **Oracle Adapter**: reads/writes REPOS_MANAGER schema (CI_*, CDI_* tables)
- **Local Metadata Cache**: JSON/SQLite cache for offline work and performance
- Always fetches latest version per element: `MAX(IVID) GROUP BY IRID`

### 5. External Low-Code (Forms/Reports)

ToolJet runs as a separate Docker service, connects directly to Oracle DB. See [FORMS_REPORTS_STRATEGY.md](FORMS_REPORTS_STRATEGY.md).

---

## AI + MCP Memory Architecture

Inspired by [agent-memory-mcp](https://habr.com/ru/articles/1006756/).

```mermaid
flowchart TD
    Agent[AI Agent] -->|store| Memory[(SQLite Memory Store)]
    Agent -->|recall| Memory
    Agent -->|generate| Code[PL/SQL Code]
    Code --> MR[Merge Request]
    MR -->|human review| Approve{Approve?}
    Approve -->|yes| Writer[repo-writer.ts]
    Approve -->|no| Feedback[Feedback to Memory]
    Writer --> CIDB["CI_* / CDI_* tables"]
    Feedback --> Memory
```

**Four memory types:**

| Type | Purpose | Example |
|------|---------|---------|
| episodic | What happened (events, experiments) | "Tried migration v3 -- broke due to type mismatch" |
| semantic | Facts and knowledge (long-term) | "Project uses JWT auth, chi router" |
| procedural | How to do things (repeatable) | "Deploy: make build, docker push, kubectl apply" |
| working | Current task context (short-lived) | "Currently debugging payment retry logic" |

**Merge/Approve workflow:**

```
AI generates code/change
       |
  MergeRequest (JSON diff)
       |
  Human reviews in UI
       |
  Approve -> repo-writer.ts -> CI_*/CDI_* tables + VCS commit
  Reject -> feedback stored as episodic memory
```

---

## Designer Repository DB Schema (REPOS_MANAGER)

Key tables used by Relational Horizon:

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `CI_MODULES` | Module definitions | IRID, NAME, PARENT_IVID, MODULE_TYPE |
| `CI_APP_SYS_FUNCTIONS` | Business functions | IRID, NAME_IN_CONTEXT, PARENT_IVID |
| `CI_APP_SYS_MODULES` | App system module links | IRID, NAME_IN_CONTEXT, PARENT_IVID |
| `CI_MODULE_NETWORKS` | Module dependencies | PARENT_MODULE_REFERENCE, CHILD_MODULE_REFERENCE |
| `CI_MODULE_UNITS` | Module units (blocks) | IRID, NAME, GENERAL_MODULE_REFERENCE |
| `CI_PLSQL_MODULES` | PL/SQL modules | IRID, NAME, PLSQL_MODULE_TYPE |
| `CI_PLSQL_MOD_IMPLEMENTATIONS` | PL/SQL implementations | IRID, PLSQL_MODULE_REFERENCE |
| `CDI_TEXT` | Text content (descriptions, source) | TXT_REF, TXT_SEQ, TXT_TEXT |

**Versioning**: each element has IRID (identity) + IVID (version). Latest version = `MAX(IVID) GROUP BY IRID`.

---

## Technology Stack

| Component | Technology | Why |
|-----------|-----------|-----|
| Repository DB | Oracle (REPOS_MANAGER) | Existing Designer DB, unchanged |
| Backend | NestJS + TypeScript | Modular, strongly typed, GraphQL-ready |
| Frontend | React + Next.js + React Flow | Modern diagramming, SSR |
| PL/SQL Editor | Monaco Editor | VS Code engine, syntax highlighting |
| AI Memory | SQLite + Ollama embeddings | Local, persistent, no external API |
| VCS | Git / SVN (abstract provider) | Flexible, switchable |
| Forms/Reports | ToolJet (self-hosted) | Open-source low-code, native Oracle |
| DB Connection | oracledb (node-oracledb) | Official Oracle Node.js driver |

---

## Roadmap

### Phase I -- Foundation (Current)
- Repository introspection (read CI_* tables, latest IVID)
- Schema snapshot to JSON
- VCS sync (Git + SVN providers)
- CLI tools: `rh introspect`, `rh snapshot`, `rh sync`

### Phase II -- Web UI
- Function Hierarchy Diagrammer (React Flow)
- Module Network Diagrammer (React Flow)
- ERD / Entity Modeler (React Flow)
- PL/SQL Editor (Monaco + AI assist)
- Repository Object Navigator (tree view)

### Phase III -- AI + Write-back
- AI-driven PL/SQL code generation with MCP memory
- Merge Request system (AI proposes, human approves, writes to DB)
- Diff viewer (before/after in Designer DB)
- Dataflow Diagrammer

### Phase IV -- Forms/Reports Migration
- ToolJet integration for Forms replacement
- Report generation via ToolJet
- Gradual migration path documentation
