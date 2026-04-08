# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS v4

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Cross-Cloud Serverless Orchestrator

A web app that simulates a Cross-Cloud Serverless Orchestration system for resilient workflows.

### Features
- Three cloud service simulations: AWS, Azure, GCP
- Each service randomly succeeds or fails with status logging
- Orchestrator tries AWS first, then falls back to Azure, then GCP
- Retry logic: 2 retries per cloud before failover
- Terminal-style log viewer showing step-by-step execution
- Orchestration history stored in PostgreSQL
- Dark mode, mission-control aesthetic

### Artifacts
- `artifacts/cloud-orchestrator` — React + Vite frontend (served at `/`)
- `artifacts/api-server` — Express backend (served at `/api`)

### API Endpoints
- `POST /api/orchestrate` — Run a task through the cloud orchestration pipeline
- `GET /api/orchestrate/history` — Get recent orchestration runs
- `GET /api/healthz` — Health check

### Database Schema
- `orchestration_runs` table — stores task name, success flag, which cloud completed it, attempt count, duration, and full log JSON
