import { describe, expect, it } from "vitest";
import { redactMetadata } from "./index.js";

describe("@oracle/observability secret redaction", () => {
  it("redacts secrets, private keys, tokens, and database URLs recursively", () => {
    const out = redactMetadata({
      wallet: "GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y",
      privateKey: "should-never-appear",
      nested: {
        authSecret: "super-secret",
        database_url: "postgresql://user:pass@host/db",
        ok: "visible",
      },
    }) as Record<string, unknown>;

    expect(out.wallet).toBe("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
    expect(out.privateKey).toBe("[REDACTED]");
    expect((out.nested as Record<string, unknown>).authSecret).toBe("[REDACTED]");
    expect((out.nested as Record<string, unknown>).database_url).toBe("[REDACTED]");
    expect((out.nested as Record<string, unknown>).ok).toBe("visible");
  });
});
