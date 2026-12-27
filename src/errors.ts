/**
 * Typed, coded errors with actionable hints and a docs link.
 *
 * Every framework-thrown error carries a stable `DJSBOT_Exxx` code so it can be
 * grepped, documented, and matched on in production. This is the opposite of an
 * anonymous `throw new Error("something went wrong")`.
 *
 * @module errors
 */
import { CUSTOM_ID_MAX_LENGTH, DOCS_BASE_URL } from "./constants.js";

/** Catalogue of framework error codes and their default messages/hints. */
export const ERROR_CATALOGUE = {
  /** Missing bot token. */
  DJSBOT_E001: {
    title: "Missing bot token",
    hint: "Provide `token` in defineBot() or set the DISCORD_TOKEN env var.",
  },
  /** Missing application client id. */
  DJSBOT_E002: {
    title: "Missing application client id",
    hint: "Set `clientId` in defineBot() or the DISCORD_CLIENT_ID env var - required to deploy commands.",
  },
  /** Duplicate command name. */
  DJSBOT_E010: {
    title: "Duplicate command name",
    hint: "Two commands registered under the same name. Command names must be unique.",
  },
  /** Duplicate component id. */
  DJSBOT_E011: {
    title: "Duplicate component id",
    hint: "Two components share the same id. Button, menu item, select and modal ids must be unique per type.",
  },
  /** Invalid command or option name. */
  DJSBOT_E012: {
    title: "Invalid command or option name",
    hint: "Slash command, subcommand, group and option names must be 1-32 chars, lowercase, and use only letters, numbers, - or _ (no spaces).",
  },
  /** Invalid component id. */
  DJSBOT_E013: {
    title: "Invalid component id",
    hint: "Button, menu item, select and modal ids must be non-empty and must not contain '$' (reserved as the customId separator). Use ':' or '-' to namespace.",
  },
  /** Invalid modal definition. */
  DJSBOT_E014: {
    title: "Invalid modal definition",
    hint: "A modal holds 1 to 5 components. A select takes 1-25 options, a radio group 2-10, a checkbox group 1-10. A default color is an integer from 0 to 0xffffff.",
  },
  /** Invalid command definition. */
  DJSBOT_E015: {
    title: "Invalid command definition",
    hint: "Discord limits: descriptions of 1-100 characters, 25 options and 25 choices per command, 8000 characters in total, and 100 slash commands (15 of each context-menu type) per scope.",
  },
  /** customId too long. */
  DJSBOT_E020: {
    title: "customId too long",
    hint: `Encoded customId exceeds Discord's ${CUSTOM_ID_MAX_LENGTH}-char limit. Store the payload out-of-band and keep only a short key.`,
  },
  /** Invalid customId payload. */
  DJSBOT_E021: {
    title: "Invalid customId payload",
    hint: "The component payload could not be decoded. It may have been produced by an incompatible version.",
  },
  /** Service resolution failed. */
  DJSBOT_E030: {
    title: "Service resolution failed",
    hint: "Services depend on each other in a cycle. Check the `deps` arrays and break the loop.",
  },
  /** Unknown service. */
  DJSBOT_E031: {
    title: "Unknown service",
    hint: "A service that was never registered was requested. Check the token, and the `deps` arrays that name it.",
  },
  /** Feature contract not satisfied. */
  DJSBOT_E040: {
    title: "Feature contract not satisfied",
    hint: "A feature/plugin `requires` a capability that nothing `provides`.",
  },
  /** Capability conflict. */
  DJSBOT_E041: {
    title: "Capability conflict",
    hint: "A plugin lists in `conflicts` a capability that something else provides. Load one or the other.",
  },
  /** Invalid option value. */
  DJSBOT_E050: {
    title: "Invalid option value",
    hint: "A command option failed runtime validation at the Discord boundary.",
  },
  /** Loader error. */
  DJSBOT_E060: {
    title: "Loader error",
    hint: "A discovered file could not be imported or exported no valid definitions.",
  },
  /** Privileged intent required. */
  DJSBOT_E070: {
    title: "Privileged intent required",
    hint: "Enable the intent in the Developer Portal (Bot > Privileged Gateway Intents), or drop it with `intents: { remove: [...] }`.",
  },
  /** Invalid job schedule. */
  DJSBOT_E080: {
    title: "Invalid job schedule",
    hint: 'Use a duration ("30s", "5m", "1h"), a 5-field cron expression ("0 3 * * *") or a macro ("@daily").',
  },
} as const;

/** Union of all known error codes. */
export type ErrorCode = keyof typeof ERROR_CATALOGUE;

/** Options accepted when constructing a {@link BotError}. */
export interface BotErrorOptions {
  /** Extra human context appended to the catalogue title. */
  readonly detail?: string;
  /** Overrides the catalogue hint for this specific occurrence. */
  readonly hint?: string;
  /** The underlying error, preserved as `cause`. */
  readonly cause?: unknown;
  /** Arbitrary structured metadata for logging. */
  readonly meta?: Record<string, unknown>;
}

/**
 * A framework error with a stable code, an actionable hint, and a docs link.
 *
 * @example
 * throw new BotError("DJSBOT_E001", { detail: "no token found in env" });
 */
export class BotError extends Error {
  /** The stable error code (e.g. `DJSBOT_E001`). */
  public readonly code: ErrorCode;
  /** A short, actionable suggestion for fixing the problem. */
  public readonly hint: string;
  /** Deep-link to the docs page for this code. */
  public readonly docs: string;
  /** Optional structured metadata attached for logging. */
  public readonly meta?: Record<string, unknown>;

  public constructor(code: ErrorCode, options: BotErrorOptions = {}) {
    const entry = ERROR_CATALOGUE[code];
    const message = options.detail ? `${entry.title}: ${options.detail}` : entry.title;
    super(message, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = "BotError";
    this.code = code;
    this.hint = options.hint ?? entry.hint;
    this.docs = `${DOCS_BASE_URL}#${code.toLowerCase()}`;
    if (options.meta) this.meta = options.meta;
    Error.captureStackTrace?.(this, BotError);
  }

  /** Renders a multi-line, developer-friendly representation. */
  public override toString(): string {
    return `${this.name} [${this.code}]: ${this.message}\n  ↳ ${this.hint}\n  ↳ ${this.docs}`;
  }
}

/** Type guard for {@link BotError}. */
export function isBotError(value: unknown): value is BotError {
  return value instanceof BotError;
}
