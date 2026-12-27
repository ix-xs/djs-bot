/**
 * Audit trail - a structured, queryable record of who did what.
 *
 * Write audit entries to one or more **sinks** (in-memory, a {@link KVStore}, or
 * the logger). When configured on the bot, `ctx.audit(action, details)` is
 * available in every handler, and command usage can be recorded automatically.
 *
 * @module audit
 */
import comfort from "@ix-xs/node-comfort";
import { deprecated } from "./deprecate.js";
import { createLogger, type Logger } from "./logger.js";
import { upgradeStore, type KVStore } from "./store.js";

/** A single audit record. */
export interface AuditEntry {
  /** Unique id. */
  id: string;
  /** Unix ms. */
  timestamp: number;
  /** What happened, e.g. `"member.ban"` or `"command:ban"`. */
  action: string;
  /** Who did it. */
  actorId?: string;
  /** Who/what it was done to. */
  targetId?: string;
  /** Where. */
  guildId?: string | null;
  /** Arbitrary structured context. */
  metadata?: Record<string, unknown>;
}

/** A destination audit entries are written to. */
export interface AuditSink {
  /** Stores one entry. May be async. */
  record(entry: AuditEntry): void | Promise<void>;
  /** Optional read support, enabling {@link AuditLog.query}. */
  query?(): AuditEntry[] | Promise<AuditEntry[]>;
}

/** Filter for {@link AuditLog.query}. */
export interface AuditFilter {
  /** Only entries with this exact action name. */
  action?: string;
  /** Only entries triggered by this user id. */
  actorId?: string;
  /** Only entries recorded in this guild. */
  guildId?: string;
  /** Only entries at/after this Unix ms. */
  since?: number;
  /** Max entries (newest first). */
  limit?: number;
}

/** A configured audit log. */
export interface AuditLog {
  /** Records an entry (id/timestamp filled in for you). */
  record(action: string, data?: Omit<Partial<AuditEntry>, "action">): Promise<AuditEntry>;
  /** Queries entries (newest first) from the first read-capable sink. */
  query(filter?: AuditFilter): Promise<AuditEntry[]>;
}

function applyFilter(entries: AuditEntry[], filter: AuditFilter = {}): AuditEntry[] {
  let out = entries.filter(
    (e) =>
      (filter.action === undefined || e.action === filter.action) &&
      (filter.actorId === undefined || e.actorId === filter.actorId) &&
      (filter.guildId === undefined || e.guildId === filter.guildId) &&
      (filter.since === undefined || e.timestamp >= filter.since),
  );
  out = out.sort((a, b) => b.timestamp - a.timestamp);
  return filter.limit ? out.slice(0, filter.limit) : out;
}

/** An in-memory sink (bounded ring buffer). */
export function memoryAuditSink(max = 5000): AuditSink {
  const entries: AuditEntry[] = [];
  return {
    record(entry) {
      entries.push(entry);
      if (entries.length > max) entries.shift();
    },
    query: () => [...entries],
  };
}

/** A sink that persists entries in a {@link KVStore} (one key per entry). */
export function storeAuditSink(
  store: KVStore,
  options: {
    /** The key prefix entries are stored under. Default `"audit"`. */
    namespace?: string;
    /** How long an entry is kept, e.g. `"90d"`. Default: forever. */
    ttl?: number | string;
  } = {},
): AuditSink {
  const ns = upgradeStore(store).namespace<AuditEntry>(options.namespace ?? "audit");
  return {
    async record(entry) {
      await ns.set(entry.id, entry, options.ttl);
    },
    async query() {
      return (await ns.entries()).map(([, entry]) => entry);
    },
  };
}

/** The sinks that were given no logger, and take the bot's. */
const wantsLogger = new WeakMap<AuditSink, (logger: Logger) => void>();

/** Gives the logger of the bot to a {@link loggerAuditSink} created without one. */
export function useBotLogger(sink: AuditSink, logger: Logger): void {
  wantsLogger.get(sink)?.(logger);
}

/**
 * A sink that writes each entry to the structured logger: the one you pass, or
 * the logger of the bot when the sink is in `defineBot({ audit })`, with its
 * level and its format. Outside a bot, it falls back to a default logger.
 */
export function loggerAuditSink(logger?: Logger): AuditSink {
  let target = logger;
  const sink: AuditSink = {
    record(entry) {
      target ??= createLogger();
      target.info({ audit: entry }, `audit: ${entry.action}`);
    },
  };
  if (!logger) wantsLogger.set(sink, (given) => void (target = given));
  return sink;
}

/** Options for {@link createAuditLog}. */
export interface AuditLogOptions {
  /**
   * A single sink.
   * @deprecated Use `sinks: [sink]`. It will be removed in 2.0.
   */
  sink?: AuditSink;
  /** Where entries are written; each entry goes to all of them. */
  sinks?: AuditSink[];
}

/**
 * Creates an {@link AuditLog}. Defaults to an in-memory sink if none is given.
 * @example const audit = createAuditLog({ sinks: [loggerAuditSink(logger), storeAuditSink(store)] });
 */
export function createAuditLog(options: AuditLogOptions = {}): AuditLog {
  // The deprecated `sink` is the first of the sinks, as it always was.
  if (options.sink !== undefined) deprecated("DJS_BOT_DEP_AUDIT_SINK", "The audit option `sink`", "`sinks: [sink]`");
  const sinks = [...(options.sink ? [options.sink] : []), ...(options.sinks ?? [])];
  if (sinks.length === 0) sinks.push(memoryAuditSink());

  return {
    async record(action, data = {}) {
      const entry: AuditEntry = { id: comfort.id.nano(12), timestamp: Date.now(), action, ...data };
      // Best-effort: a failing sink (e.g. a transient store error) must never
      // break the command that recorded the entry. Failures are swallowed here;
      // add a logger sink if you want them surfaced.
      // `async` turns a sink that throws synchronously into a rejection too.
      await Promise.allSettled(sinks.map(async (s) => s.record(entry)));
      return entry;
    },
    async query(filter) {
      for (const sink of sinks) {
        if (sink.query) return applyFilter(await sink.query(), filter);
      }
      return [];
    },
  };
}
