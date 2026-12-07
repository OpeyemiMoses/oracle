import { randomUUID } from "node:crypto";

export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_WEIGHT: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const REDACTED_KEYS = new Set([
  "secret",
  "password",
  "token",
  "apikey",
  "api_key",
  "privatekey",
  "private_key",
  "seed",
  "mnemonic",
  "authorization",
  "cookie",
  "database_url",
  "redis_url",
]);

export function redactMetadata(input: unknown): unknown {
  if (input === null || input === undefined) return input;
  if (Array.isArray(input)) return input.map(redactMetadata);
  if (typeof input === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      const lower = k.toLowerCase();
      if (REDACTED_KEYS.has(lower) || lower.includes("secret") || lower.includes("privatekey")) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = redactMetadata(v);
      }
    }
    return out;
  }
  return input;
}

export interface Logger {
  debug(message: string, meta?: Record<string, unknown>): void;
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
  child(context: Record<string, unknown>): Logger;
}

export function createLogger(service: string, baseContext: Record<string, unknown> = {}): Logger {
  const minLevel = (process.env.LOG_LEVEL as LogLevel | undefined) ?? "info";
  const minWeight = LEVEL_WEIGHT[minLevel] ?? LEVEL_WEIGHT.info;

  const emit = (level: LogLevel, message: string, meta?: Record<string, unknown>) => {
    if (LEVEL_WEIGHT[level] < minWeight) return;
    const entry = {
      timestamp: new Date().toISOString(),
      level,
      service,
      message,
      ...(redactMetadata({ ...baseContext, ...(meta ?? {}) }) as Record<string, unknown>),
    };
    const line = JSON.stringify(entry);
    if (level === "error") {
      process.stderr.write(`${line}\n`);
    } else {
      process.stdout.write(`${line}\n`);
    }
  };

  return {
    debug: (message, meta) => emit("debug", message, meta),
    info: (message, meta) => emit("info", message, meta),
    warn: (message, meta) => emit("warn", message, meta),
    error: (message, meta) => emit("error", message, meta),
    child: (context) => createLogger(service, { ...baseContext, ...context }),
  };
}

export function createTraceId(): string {
  return randomUUID();
}

export interface ProviderHealth {
  provider: string;
  status: "healthy" | "degraded" | "unavailable";
  latencyMs: number | null;
  checkedAt: string;
  details?: string;
}
