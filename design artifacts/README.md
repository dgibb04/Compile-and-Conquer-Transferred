# Design Artifacts Diagram Regeneration

This folder contains diagram source files (`.mmd`) and generated diagram outputs (`.svg`, `.png`) for Sprint 2.

## Source of Truth
Edit these Mermaid source files:
- `design artifacts/High-Level Architecture/sprint2-system-component.mmd`
- `design artifacts/High-Level Architecture/sprint2-deployment-topology.mmd`
- `design artifacts/High-Level Object Design/sprint2-domain-object-model.mmd`
- `design artifacts/High-Level Object Design/sprint2-backend-service-model.mmd`
- `design artifacts/High-Level Object Design/sprint2-client-runtime-model.mmd`

Generated files should be updated after any `.mmd` change.

## Prerequisites
- Node.js + npm installed
- Run commands from repo root: `d:\Dev\School\SE4450\Compile-and-Conquer`
- Mermaid CLI is used via `npx` (no permanent install required)

## Regenerate One Diagram
```powershell
npx --yes @mermaid-js/mermaid-cli -i "design artifacts/High-Level Architecture/sprint2-system-component.mmd" -o "design artifacts/High-Level Architecture/sprint2-system-component.svg" -t neutral
```

To generate PNG instead of SVG, change output extension:
```powershell
npx --yes @mermaid-js/mermaid-cli -i "design artifacts/High-Level Architecture/sprint2-system-component.mmd" -o "design artifacts/High-Level Architecture/sprint2-system-component.png" -t neutral -b white
```

## Regenerate All Sprint 2 Diagrams
```powershell
$charts = @(
  @{ in = "design artifacts/High-Level Architecture/sprint2-system-component.mmd"; outBase = "design artifacts/High-Level Architecture/sprint2-system-component" },
  @{ in = "design artifacts/High-Level Architecture/sprint2-deployment-topology.mmd"; outBase = "design artifacts/High-Level Architecture/sprint2-deployment-topology" },
  @{ in = "design artifacts/High-Level Object Design/sprint2-domain-object-model.mmd"; outBase = "design artifacts/High-Level Object Design/sprint2-domain-object-model" },
  @{ in = "design artifacts/High-Level Object Design/sprint2-backend-service-model.mmd"; outBase = "design artifacts/High-Level Object Design/sprint2-backend-service-model" },
  @{ in = "design artifacts/High-Level Object Design/sprint2-client-runtime-model.mmd"; outBase = "design artifacts/High-Level Object Design/sprint2-client-runtime-model" }
)

foreach ($c in $charts) {
  npx --yes @mermaid-js/mermaid-cli -i $c.in -o "$($c.outBase).svg" -t neutral
  npx --yes @mermaid-js/mermaid-cli -i $c.in -o "$($c.outBase).png" -t neutral -b white
}
```

## Verify Outputs
```powershell
Get-ChildItem "design artifacts/High-Level Architecture" -Filter "sprint2-*.*"
Get-ChildItem "design artifacts/High-Level Object Design" -Filter "sprint2-*.*"
```

## Notes
- Use quotes around paths because folder names contain spaces.
- Keep the `.mmd`, `.svg`, and `.png` files committed together.
