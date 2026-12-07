# Contributing to ORACLE

Thank you for considering contributing to **ORACLE**.

## Repository Structure

```text
apps/
  web/        Next.js 15 frontend (https://oracle.devhub.forum)
  api/        Fastify + Prisma REST API
  worker/     BullMQ reconciliation, agent runner, and X mention relay
packages/
  solana/             Solana RPC, explorer links, balances, Buying Key sweep
  protocols/predict/  PREDICT pm-AMM adapter and exact quote math
  agents/             Deterministic policy engine and strategy schemas
  intelligence/       Groq research and evidence pipeline
  database/           Prisma schema and client
  validation/         Shared Zod schemas and DTOs
  ui/                 Shared UI components
```

## Development Workflow

1. Fork the repository and create a branch from `main` (for example `feat/my-feature` or `fix/my-bug`).
2. Install dependencies with `pnpm install`.
3. Configure your local `.env` (never commit `.env` or real secrets).
4. Run `pnpm build` and `pnpm -r test` before opening a pull request.

## Coding Standards

- TypeScript strict mode across all packages and apps.
- Validate all external API inputs with Zod (`@oracle/validation`).
- Never fabricate on-chain data, APYs, prices, or transaction receipts.
- Keep commits concise and scoped (`feat(...)`, `fix(...)`, `chore(...)`, `docs(...)`).

## Pull Requests & Issues

- Use the provided templates in `.github/ISSUE_TEMPLATE/` and `.github/PULL_REQUEST_TEMPLATE.md`.
- Include reproduction steps for bug reports and verification commands for pull requests.
