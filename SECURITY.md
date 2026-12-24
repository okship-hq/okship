# Security Policy

## Reporting a Vulnerability

Please report security issues privately via GitHub Security Advisories at:
`https://github.com/okship-hq/okship/security/advisories/new`

Do **not** open public issues for suspected vulnerabilities involving credential storage, gate authorization bypass, SSRF in the audit engine, or supply chain integrity.

We aim to acknowledge reports within 48 hours and ship fixes within 7 days for critical issues.

## Design Guarantees

1. **Zero secrets in AI context**: `okship connect` captures third-party tokens exclusively in a localhost ephemeral form (with capability token + CSRF protection) and stores them in the OS keychain or memory/env. Tokens are never printed to stdout/stderr or returned in JSON envelopes.
2. **No self-approval**: Local and cloud gates require human browser interaction. There is no CLI flag or MCP tool that approves a gate on a human's behalf.
3. **SSRF protection**: The deterministic audit engine resolves DNS and rejects private, loopback, link-local, multicast, and cloud metadata IP ranges before making outbound HTTP requests (unless explicitly disabled in isolated unit tests).
4. **Minimal supply chain**: The published `okship` CLI ships without `postinstall` scripts and with minimal runtime dependencies. Production releases use npm Trusted Publishing (GitHub Actions OIDC) with provenance attestations.
5. **Opt-in telemetry**: Telemetry is strictly **off** by default. Set `OKSHIP_TELEMETRY=1` to opt in.
