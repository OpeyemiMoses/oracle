# Security Policy

## Supported Versions

The latest deployment on `main` (`https://oracle.devhub.forum`) is actively maintained and supported.

## Security Architecture Highlights

- **Non-Custodial Primary Wallets:** ORACLE never requests or stores primary wallet private keys. All standard Solana Mainnet transactions are returned unsigned for user wallet signing.
- **Bounded Buying Keys:** Optional X.com and agent Buying Keys are isolated from primary wallets, encrypted at rest with AES-256-GCM, capped per-trade and daily, and restricted so only the verified owner wallet can sweep funds or manage positions.
- **Creator-Seed Lock:** Once external traders stake in a created market, creator seed LP withdrawal and market deletion are rejected server-side (`409 Conflict`).

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Instead, report suspected vulnerabilities privately via GitHub Security Advisories (`Security -> Advisories -> Report a vulnerability`) or contact the repository maintainer directly (`@OpeyemiMoses`). Please include:

- A clear description of the vulnerability and affected endpoint/component
- Steps to reproduce or proof-of-concept
- Potential impact and any suggested remediation

We aim to acknowledge security reports within 48 hours and coordinate a fix before public disclosure.
