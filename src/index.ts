/**
 * `@ix-xs/djs-bot` - Discord bots, fully typed.
 *
 * A TypeScript-first framework on top of discord.js: typed commands, buttons
 * and forms, automatic intents and deferral, i18n, jobs, a store and a CLI.
 *
 * @packageDocumentation
 */

// Core entry points
export { Bot, defineBot, isBot, type BotDescription, type BotStats, type DeployCallOptions } from "./bot.js";
export { env, loadEnvFile, type BotConfig, type DeployConfig, type FeatureSource } from "./config.js";

// Definitions (the authoring surface)
export {
  defineCommand,
  subcommand,
  defineUserCommand,
  defineMessageCommand,
  defineEvent,
  defineTrigger,
  defineButton,
  defineMenuItem,
  defineStringSelect,
  defineSelectMenu,
  defineUserSelect,
  defineRoleSelect,
  defineChannelSelect,
  defineMentionableSelect,
  defineModal,
  defineService,
  defineJob,
  definePlugin,
  defineFeature,
  type CommandDefinition,
  type CommandInput,
  type SubcommandDefinition,
  type SubcommandGroupDefinition,
  type SubcommandInput,
  type UserCommandDefinition,
  type UserCommandInput,
  type MessageCommandDefinition,
  type MessageCommandInput,
  type InstallContext,
  type InteractionContext,
  type TriggerDefinition,
  type TriggerInput,
  type TriggerContext,
  type TriggerMode,
  type TriggerPattern,
  type EventDefinition,
  type ButtonDefinition,
  type ButtonInput,
  type ButtonVisualOptions,
  type MenuItemDefinition,
  type MenuItemInput,
  type MenuItemVisualOptions,
  type StringSelectDefinition,
  type SelectMenuDefinition,
  type SelectMenuInput,
  type SelectVisualOptions,
  type NativeSelectVisualOptions,
  type SelectType,
  type SelectRoutable,
  type AnySelectDefinition,
  type UserSelectDefinition,
  type RoleSelectDefinition,
  type ChannelSelectDefinition,
  type MentionableSelectDefinition,
  type ModalDefinition,
  type ModalInput,
  type JobDefinition,
  type JobInput,
  type JobContext,
  type EventContext,
  type PluginDefinition,
  type PluginInput,
  type PluginApp,
  type HookRegistrar,
  type MiddlewareFn,
  type FeatureDefinition,
  type FeatureInput,
  type AnyDefinition,
} from "./definitions.js";

// Schema builders
export {
  s,
  p,
  field,
  oneOf,
  type FieldKind,
  type FileType,
  type FieldChoice,
  type FieldOutput,
  type OptionKind,
  type OptionDef,
  type OptionMap,
  type InferOptions,
  type ParamCodec,
  type ParamMap,
  type InferParams,
  type FieldDef,
  type FieldMap,
  type InferFields,
} from "./schema.js";
export type { FieldText, ModalTextOptions } from "./modal.js";

// Guards
export {
  guard,
  pass,
  fail,
  inGuild,
  dmOnly,
  hasPermission,
  botHasPermission,
  inChannel,
  hasRole,
  ownerOnly,
  guildOwnerOnly,
  cooldown,
  anyOf,
  not,
  type Guard,
  type GuardFn,
  type GuardResult,
  type CooldownScope,
} from "./guards.js";

// Contexts
export { describeInteraction, toAutocompleteChoices } from "./context.js";
export type {
  DeferOption,
  InteractionSummary,
  ShowModalFn,
  BaseContext,
  CommandContext,
  UserCommandContext,
  MessageCommandContext,
  ButtonContext,
  MenuItemContext,
  SelectMenuContext,
  ModalContext,
  ReplyFn,
  UpdateFn,
  ReplyContent,
  SemanticReplyOptions,
  AutocompleteContext,
  AutocompleteHandler,
  AutocompleteResult,
  AutocompleteChoice,
  AutocompleteOptions,
  NormalizedChoices,
} from "./context.js";

// Container / services
export { Container, type ServiceDefinition, type ServiceMap } from "./container.js";

// Registry
export { Registry, type Registrable } from "./registry.js";

// Intents
export { computeIntents, type ComputedIntents, type IntentAdjustments } from "./intents.js";

// The framework's own user-facing wording and colours
export {
  DEFAULT_MESSAGES,
  DEFAULT_THEME,
  type FrameworkMessages,
  type MessageKey,
  type MessageValue,
  type MessageVars,
  type Theme,
} from "./messages.js";

// Deploy
export {
  deployCommands,
  clearCommands,
  planDeployment,
  buildCommandTree,
  commandToJSON,
  commandsEqual,
  type DeployOptions,
  type DeployResult,
  type DeployTargetResult,
  type DeploymentPlan,
  type ClearOptions,
} from "./deploy.js";

// customId codec
export { encodeCustomId, decodeCustomId, customIdKey } from "./customId.js";

// Errors
export { BotError, isBotError, ERROR_CATALOGUE, type ErrorCode, type BotErrorOptions } from "./errors.js";

// Logger
export { Logger, createLogger, type LogLevel, type LoggerOptions } from "./logger.js";

// Constants
export { VERSION, FRAMEWORK_NAME, CUSTOM_ID_MAX_LENGTH, DOCS_URL } from "./constants.js";

// Formatting helpers (mentions, emojis, timestamps, allowed-mentions)
export { mention, emoji, timestamp, allowedMentions, TimestampStyles } from "./format.js";

// Component builders (rows + Components V2) and smart caching/resolution
export {
  ui,
  type CollapsibleChild,
  type CollapsibleItemOptions,
  type ContainerChild,
  type ContainerOptions,
  type MenuGroupOptions,
  type PollOptions,
  type ThumbnailOptions,
} from "./ui.js";
export { TTLCache, createCache, resolve, isHiddenChannel, type TTLCacheOptions } from "./cache.js";

// Interactive helpers
export {
  paginate,
  confirm,
  type Page,
  type PagePayload,
  type PaginateOptions,
  type ConfirmOptions,
} from "./pagination.js";

// Asset URLs & voice-state helpers
export { assets, type ImageOptions } from "./assets.js";
export { voice } from "./voice.js";

// Sharding
export { isShardChild, normalizeSharding, launchShardManager, type ShardingOptions } from "./sharding.js";

// Internationalisation
export { createI18n, type I18n, type I18nOptions, type Messages, type PluralForms } from "./i18n.js";

// Persistence (key-value stores)
export {
  memoryStore,
  sqliteStore,
  createStore,
  defineStore,
  type KVStore,
  type KVBackend,
} from "./store.js";

// Scheduling
export { parseSchedule, type ParsedSchedule, type CronField } from "./scheduler.js";

// Audit trail
export {
  createAuditLog,
  memoryAuditSink,
  storeAuditSink,
  loggerAuditSink,
  type AuditLog,
  type AuditEntry,
  type AuditSink,
  type AuditFilter,
  type AuditLogOptions,
} from "./audit.js";

// Feature flags
export {
  createFeatureFlags,
  featureEnabled,
  type FeatureFlags,
  type FeatureFlagsOptions,
  type FlagScope,
} from "./flags.js";

// Health / metrics HTTP server
export { startHealthServer, toPrometheus, type HealthStatus, type HealthOptions } from "./health.js";

// Resilience (rate limiting, circuit breaking, retry, timeout)
export {
  createRateLimiter,
  rateLimit,
  RateLimiter,
  createCircuitBreaker,
  CircuitBreaker,
  CircuitOpenError,
  retry,
  timeout,
  type RateLimiterOptions,
  type RateLimitResult,
  type CircuitBreakerOptions,
  type CircuitState,
  type RetryOptions,
} from "./resilience.js";

// Convenience re-exports of the discord.js enums & builders used most.
export {
  ButtonStyle,
  TextInputStyle,
  ChannelType,
  PermissionFlagsBits,
  GatewayIntentBits,
  MessageFlags,
  ActivityType,
  Partials,
  Events,
  Colors,
  EmbedBuilder,
  AttachmentBuilder,
  ActionRowBuilder,
  Collection,
} from "discord.js";
