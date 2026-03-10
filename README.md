# Relational Horizon

> Open-source, AI-driven replacement for Oracle Designer.  
> Bring your own database. Keep your repository. Modernize your workflow.

## What is this?

**Relational Horizon** is a modern open-source tool that replaces the Oracle Designer 10g UI while keeping the existing Oracle Designer repository database (`REPOS_MANAGER` schema, `CI_*`/`CDI_*` tables) as the single source of truth.

It provides:

- **All Designer functions** (Function Hierarchy, Module Network, ERD, PL/SQL editing, Repository Browser) in a modern web UI
- **AI-driven development** with persistent memory (MCP-style) for PL/SQL code generation
- **Merge/Approve workflow** -- AI proposes changes, humans review and approve before writing to Designer DB
- **VCS sync** -- export Designer DB state to Git or SVN with an abstract provider interface
- **Forms/Reports migration** -- ToolJet integration as an open-source low-code replacement

## Architecture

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

## Quick Start

```bash
# Clone
git clone https://github.com/your-org/relational-horizon.git
cd relational-horizon

# Install dependencies
npm install

# Start Oracle DB (Docker)
docker compose up -d oracle

# Run introspection against Designer repository
npx rh introspect --dsn localhost:1521/ORCL --user REPOS_MANAGER

# Export snapshot to VCS
npx rh sync --vcs git --repo-path ./repo
```

## Project Structure

```
packages/
  core/           # Metadata engine, Designer DB reader/writer, VCS sync
  adapters/
    oracle/       # Oracle connection adapter (oracledb)
  ai/             # AI agent + MCP-style persistent memory
  cli/            # CLI: rh introspect, rh snapshot, rh sync
docs/
  ARCHITECTURE.md           # Full architecture documentation
  DESIGNER_FUNCTIONS.md     # Which Designer features we cover
  FORMS_REPORTS_STRATEGY.md # ToolJet migration path for Forms/Reports
```

## Roadmap

| Phase | What | Status |
|-------|------|--------|
| I | Repository introspection, snapshot, VCS sync, CLI | In Progress |
| II | Web UI: Function Hierarchy, Module Network, ERD, PL/SQL Editor | Planned |
| III | AI code generation, merge/approve workflow | Planned |
| IV | ToolJet integration for Forms/Reports replacement | Planned |

## Technology Stack

| Component | Technology | Why |
|-----------|-----------|-----|
| Repository DB | Oracle (REPOS_MANAGER) | Existing Designer DB, unchanged |
| Backend | NestJS + TypeScript | Modular, strongly typed |
| Frontend | React + Next.js + React Flow | Modern diagramming |
| AI Memory | SQLite + Ollama embeddings | Local, persistent, no API dependency |
| VCS | Git / SVN (abstract provider) | Flexible version control |
| Forms/Reports | ToolJet (self-hosted) | Open-source low-code |

## License

MIT
