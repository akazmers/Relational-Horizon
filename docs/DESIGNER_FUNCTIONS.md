# Oracle Designer Functions Coverage

## Original Oracle Designer 10g Features

| Feature | Relational Horizon | Phase | Notes |
|---------|-------------------|-------|-------|
| Repository Object Navigator | Yes | II | Tree view in React |
| Function Hierarchy Diagrammer | Yes | II | React Flow |
| Module Network Diagrammer | Yes | II | React Flow |
| Entity Relationship Diagrammer | Yes | II | React Flow |
| Dataflow Diagrammer | Yes | III | React Flow |
| Design Editor (modules, units) | Yes | II | Web-based + Monaco |
| PL/SQL Editor | Yes | II | Monaco Editor + AI assist |
| Matrix Diagrammer | Planned | Future | |
| Design Capture | Yes | I | `rh introspect` reads DB schema |
| Application Logic Capture | Yes | I | Reads CI_PLSQL_MODULES |
| Repository Reports | Yes | IV | Via ToolJet |
| Dependency Manager | Yes | I | CI_MODULE_NETWORKS reader |
| Process Modeller | Planned | Future | |
| Form Generator (.fmb) | **No** | -- | Replaced by ToolJet low-code |
| Report Generator (.rdf) | **No** | -- | Replaced by ToolJet reports |
| Web PL/SQL Generator | **No** | -- | Replaced by modern API layer |
| Server Generator (DDL) | **No** | -- | Replaced by migration tools |

## New Features (not in original Designer)

| Feature | Phase | Notes |
|---------|-------|-------|
| AI PL/SQL code generation | III | MCP memory + Ollama |
| Merge/Approve workflow | III | Code review before DB write |
| VCS sync (Git/SVN) | I | Abstract provider, switchable |
| Persistent AI memory | III | Cross-session context |
| ToolJet Forms/Reports | IV | Open-source low-code |
| Schema snapshot & diff | I | JSON export, change detection |
