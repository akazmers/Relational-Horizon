# Forms & Reports Migration Strategy

## Problem

Oracle Designer generates Oracle Forms (.fmb) and Oracle Reports (.rdf). These are proprietary, end-of-life technologies with no modern equivalent inside the Oracle ecosystem (besides APEX).

## Recommendation: ToolJet

After evaluating Budibase, Appsmith, ToolJet, Saltcorn, and OpenXava, **ToolJet** is the best fit.

### Why ToolJet

- **Native Oracle DB connector** with bundled Instant Client (21.10 + 11.2)
- **60+ drag-and-drop UI components** (tables, forms, charts, modals, tabs)
- **SQL + GUI modes** for building queries
- **Self-hosted** (Docker), AGPL 3.0 license
- **AI-powered app generation** capabilities
- **Python + JavaScript** for custom logic
- **Role-based access control** built-in
- **Active community**: 33k+ GitHub stars

### Why Not Others

| Platform | Issue |
|----------|-------|
| Appsmith | Oracle support exists but no bundled Instant Client |
| Budibase | More no-code oriented, less flexible for complex schemas |
| OpenXava | Java-only, smaller community |
| Saltcorn | Much smaller community (1.8k stars) |

## Integration Architecture

```mermaid
flowchart LR
    TJ[ToolJet UI] -->|"SQL queries"| ORA[(Oracle DB)]
    TJ -->|"REST API"| RH[Relational Horizon API]
    Users[End Users] --> TJ
    Devs[Developers] --> RH
```

ToolJet connects **directly** to the same Oracle database. No middleware needed for basic CRUD forms.

For advanced integration, ToolJet can also call the Relational Horizon REST/GraphQL API.

## Migration Path

### Step 1: Inventory
List all existing Oracle Forms and Reports. Categorize by complexity (simple CRUD, master-detail, complex logic).

### Step 2: Simple Forms First
Rebuild simple CRUD forms in ToolJet. These can often be auto-generated from table definitions.

### Step 3: Complex Forms
For master-detail and multi-step forms, use ToolJet's component composition (containers, tabs, modals).

### Step 4: Reports
Replace Oracle Reports with ToolJet table components + chart widgets. For PDF output, use ToolJet's export or a reporting library.

### Step 5: Retire Oracle Forms Runtime
Once all forms are migrated, decommission Oracle Forms/Reports runtime servers.

## Docker Setup

ToolJet is included in the project's `docker-compose.yml`:

```yaml
tooljet:
  image: tooljet/tooljet-ce:latest
  ports:
    - "3000:3000"
```

Access at `http://localhost:3000` after `docker compose up`.
