# Changelog

All notable changes to `@ix-xs/djs-bot` are documented here. This project
adheres to [Semantic Versioning](https://semver.org).

## 1.8.0

discord.js 14.29 and what Discord opened in December: overflow menus,
collapsible content, the color picker and thumbnail sizes. The whole framework
was reviewed again on the way, and several bugs are fixed. No name is
deprecated.

### Added

- **Overflow menus.** `defineMenuItem()` defines an action like a button: an
  `id`, typed `params`, `guards`, `defer`, and `run` with `ctx.update` and
  `ctx.showModal`. `ui.menu()` groups the actions, `ui.linkItem()` opens a URL.
  Files end in `.menuitem.ts`; `defineFeature({ menuItems })`,
  `harness.menuItem()` and `djs-bot generate menuitem` know them.
- **`ui.collapsible()`**: content the reader opens and closes.
- **`field.color()`**: a color picker in a modal, read as a number.
- **`ui.thumbnail(url, { size, spoiler, description })`**, and overflow menus as
  the accessory of a `ui.section`.
- The intent autopilot knows `voiceChannelStatusUpdate` and
  `voiceChannelStartTimeUpdate`.
- **Plural forms of every language** in `i18n`: `zero`, `two`, `few` and `many`
  next to `one` and `other` (type `PluralForms`).
- `djs-bot generate command tickets/open` creates the file in the folder named.

### Changed

- **discord.js 14.29 is required** (was 14.27).
- **`ctx.reply` after an update deferral sends a new message**
  (`defer: "update"`, `ctx.update.defer()`). It used to replace the message the
  component is on, so an error erased the panel. `ctx.update` edits it.
- **`bot.shutdown()` waits for the running handlers**, 10 seconds at most and
  together with the jobs, before it closes the services and the store. It takes
  no new interaction meanwhile, reports not ready to the health checks, and runs
  only once however many times it is called.
- **`i18n` plurals follow the language**: `0` is singular in French.
- **`isHiddenChannel()` reads the flag only**, as Discord recommends: anyone may
  name a channel `___hidden___`.
- `loggerAuditSink()` without a logger writes to the logger of the bot.
- A privileged intent that is not enabled makes `bot.start()` reject with
  `DJSBOT_E070`, which names the intents. The code existed but was never raised.

### Fixed

- `ctx.update.disable()` works on a Components V2 message: containers,
  sections, collapsibles, overflow menus and files.
- `bot.start()` can be called again after Discord refused the connection, and
  two calls at once connect once. It used to keep its signal handlers and do
  nothing the second time.
- Poll votes, bulk deletions and member updates reach your listeners when the
  message or the member is not in the cache: the partials were missing.
- `confirm()` and `paginate()` listen on their own message after an update
  deferral. `confirm()` no longer answers "no" to a "yes" when greying out its
  buttons fails, and a `paginate()` page that throws is logged instead of being
  an unhandled rejection.
- `flags` given by name, as an array or as a bitfield are kept by
  `ctx.reply.ephemeral()` and `paginate()`.
- `ui.row()` accepts components of different types, such as a button and an
  overflow menu.
- `commandToJSON()` has the exact return type of a slash command.

### Dependencies

- node-comfort 3.1.1. `ws`, `vite` and `semver` are updated past their security
  advisories.

## 1.7.0

node-comfort 3.1 takes over the rate limiter and the circuit breaker, which
were ported to it from djs-bot. The `rateLimit()` guard and the `antiSpam()`
plugin stay, and now count with node-comfort. Nothing breaks: the old names
keep working until 2.0, and say once what to write instead.

### Changed

- **`@ix-xs/node-comfort` 3.1 is required** (was 3.0). The Node versions are
  unchanged.
- **`rateLimit()` and `antiSpam()` count with `nc.quota`.** Valid options
  behave as before. A `limit` or a `window` that is not valid (`window:
  "soon"`, `limit: NaN`) now throws when the guard or the plugin is created,
  where it used to fall back on a window of one minute.

### Deprecated

Each one prints one `DeprecationWarning` per process, with its code. They are
removed in 2.0. `nc` is `import nc from "@ix-xs/node-comfort"`.

- The rate limiter, code `DJS_BOT_DEP_RATE_LIMITER`:
  `createRateLimiter(options)` becomes `nc.quota.create(options)`,
  `RateLimiter` becomes `Quota` (`nc.quota.Quota`), and the types
  `RateLimiterOptions` and `RateLimitResult` become `QuotaOptions` and
  `QuotaResult`. The old names are now node-comfort's objects, so they behave
  like them:
  - a `limit`, a `window` or a cost that is not valid throws instead of
    falling back on a default;
  - `reset(key)` returns `true` when the key had a window;
  - keys may be numbers too.
- The circuit breaker, code `DJS_BOT_DEP_CIRCUIT_BREAKER`:
  `createCircuitBreaker(options)` becomes `nc.circuit.create(options)`,
  `CircuitBreaker` becomes `Circuit` (`nc.circuit.Circuit`),
  `CircuitOpenError` becomes `nc.errors.CircuitOpenError`, and the types
  `CircuitBreakerOptions` and `CircuitState` become `CircuitOptions` and
  `CircuitStatus`. The old names are now node-comfort's objects:
  - a threshold or a `resetTimeout` that is not valid throws instead of
    falling back on a default;
  - `onOpen` and `onClose` run after the status has changed;
  - a throw in `onClose` rejects that call, but no longer counts as a
    failure;
  - a rejected call throws node-comfort's `CircuitOpenError`, with the message
    "The circuit is open: the call was rejected" and `code:
    "ERR_CIRCUIT_OPEN"`. `instanceof CircuitOpenError` on djs-bot's export
    still matches it, and every error a node-comfort circuit rejects a call
    with. Only building one with `new CircuitOpenError()` warns.

## 1.6.0

djs-bot stops offering its own copies of what `@ix-xs/node-comfort` already
does: every bot has node-comfort, since djs-bot depends on it. Nothing breaks:
each copy keeps working until 2.0, and says once what to write instead.

### Deprecated

Each one prints one `DeprecationWarning` per process, with its code. They are
removed in 2.0. `nc` is `import nc from "@ix-xs/node-comfort"`.

- `env()` and its helpers: use `nc.env`. Code `DJS_BOT_DEP_ENV`.
  - `env(name)`: `nc.env.required(name)`.
  - `env(name, fallback)`: `nc.env.string(name, { default: fallback })`.
  - `env.optional(name)`: `nc.env.string(name, { optional: true })`.
    `nc.env.get(name)` is close, but gives an empty value as `""`.
  - `env.number(name, fallback)`: `nc.env.number(name, { default: fallback })`.
    It also refuses `Infinity`.
  - `env.boolean(name)`: `nc.env.boolean(name, { default: false })`. Without
    `default` it is required, where `env.boolean` gave `false`.
  - `env.list(name)`: `nc.env.list(name, { default: [] })`. Without `default`
    it is required, where `env.list` gave `[]`.

  A missing or invalid variable is a `ValidationError` there, instead of an
  `Error`.
- `loadEnvFile(path)`: use `nc.env.load(path)`, which it already called. Code
  `DJS_BOT_DEP_LOAD_ENV_FILE`.
- `retry()` and `timeout()`, with the `RetryOptions` type: use
  `nc.async.retry()` and `nc.async.timeout()`. Code
  `DJS_BOT_DEP_RETRY_TIMEOUT`. The options have the same names, but
  `nc.async.retry()` has other defaults: `delay: 0`, `backoff: 1`,
  `jitter: 0`. Pass `{ delay: 200, backoff: 2, jitter: 0.2 }` to keep the
  waits of `retry()`.
- `createCache()`, `TTLCache` and the `TTLCacheOptions` type: use
  node-comfort's cache. Code `DJS_BOT_DEP_CACHE`. It is not a drop-in
  replacement:
  - `createCache(opts)` becomes
    `nc.cache.create({ ttl: "5m", max: 1000, ...opts })`, to keep the old
    defaults (node-comfort keeps entries forever, with no size limit).
  - `getOrFetch` becomes `getOrSet`.
  - `set(k, v, ttl)` becomes `set(k, v, { ttl })`.
  - `staleWhileRevalidate` is a time window in node-comfort, used only by
    `getOrSet`. Expired values are no longer returned by `get()` or `has()`.

  `resolve` and `isHiddenChannel`, which are about Discord, stay.

### Changed

- **`djs-bot init` no longer writes `env()` in the starter.** The bot reads
  `DISCORD_TOKEN`, `DISCORD_CLIENT_ID` and `DISCORD_DEV_GUILD` by itself, and
  node-comfort loads `.env` when the package is imported, so the starter's
  `defineBot()` has no `token`, `clientId` or `deploy.devGuildId` any more.
  The README examples follow, and read other variables with `nc.env`.
- The framework reads its own variables through node-comfort, and never uses
  a deprecated name.

## 1.5.0

The framework moves to `@ix-xs/node-comfort` 3.0, and gives a few names a
clearer replacement. Nothing breaks: every old name keeps working until 2.0,
and says once what to write instead.

### Changed

- **`@ix-xs/node-comfort` 3.0 is required** (was 2.2.1). The framework uses
  only its new names, so a bot never sees one of its deprecation warnings.
  The Node versions are unchanged: 22.23.4, 24.22.1 or 26.12.1, or a later
  release of these lines.

### Deprecated

Each old name prints one `DeprecationWarning` per process, the first time it
is used, with its code. `node --trace-deprecation` shows where it is called,
and `--throw-deprecation` makes it fail. They are removed in 2.0.

- `oneOf()` at the root: use `p.oneOf()`, the same codec next to the other
  params. Code `DJS_BOT_DEP_ONEOF`.
- `audit: { sink }`, in `defineBot()` and `createAuditLog()`: use
  `sinks: [sink]`. It is still used as the first of the sinks. Code
  `DJS_BOT_DEP_AUDIT_SINK`.
- `emoji.custom(name, id, animated)`: use
  `emoji.format({ name, id, animated })`. Code `DJS_BOT_DEP_EMOJI_CUSTOM`.
- `defineSelectMenu()`: use `defineStringSelect()`, which takes the same
  input; the type `SelectMenuDefinition` is now `StringSelectDefinition`. Code
  `DJS_BOT_DEP_DEFINE_SELECT_MENU`.
- `normalizeSharding()` and `launchShardManager()`: internal, with no
  replacement. `defineBot({ sharding })` and `bot.start()` do this for you.
  Code `DJS_BOT_DEP_SHARDING_INTERNALS`.

### Added

- **`defineStringSelect()`**, named like `defineUserSelect()` and the other
  native selects, with its type `StringSelectDefinition`. `djs-bot generate
  select` writes it.
- **The `CronField` type** is exported: one field of the cron schedule that
  `parseSchedule()` returns.

### Documentation

- The documentation was rebuilt as a plain reference.

## 1.4.1

A security update of `@ix-xs/node-comfort`, and new documentation.

### Security

- **`@ix-xs/node-comfort` 2.2.1 at least** (was 2.2.0). It fixes what a full
  CodeQL scan found in 2.2.0: the logger could block the process on a value
  made of thousands of line breaks followed by spaces, which a bot can receive
  in a message or a form; `time.format`, its Markdown tables and
  `fs.ensureFile` are fixed too. Nothing changes in the framework's API.
- The repository is now scanned by CodeQL on every pull request and every
  week.

### Changed

- Tested against discord.js 14.28.1.

### Documentation

- **A guide that builds one bot, page by page.** The site opens on it: create
  the Discord application, install the project, then the configuration, the
  first run, a first command, how the bot finds its files, how commands reach
  Discord, events, and putting the bot online. Each step says what to do and
  why. The topic pages follow, to read when needed.
- **Animated Discord and terminal scenes** show what the code of a page does:
  a command typed and answered, a button pressed, a menu opened, a form filled
  in, the "is thinking" of a slow reply, the output of `djs-bot dev`.
- **An API reference, one page per export**, built from the declarations of
  the package: its signature, what each parameter accepts, what it returns,
  its properties and methods, examples, the exports that use it, and the page
  of the guide that explains it. Every type links to its page, or to
  discord.js.org. In French too.
- A name of the API written in code anywhere in the guide links to its page in
  the reference. The topic pages lost their long tables of options, now in
  the reference.
- The old addresses (the landing page, the tutorial, the quick start, "All
  exports") lead to their new places.

## 1.4.0

The framework moves to `@ix-xs/node-comfort` 2.2, a security release, and
takes its rules on board: the Node versions it runs on, and what a `.env` file
may set.

### Changed

- **Node 22.23.4, 24.22.1 or 26.12.1 is required**, or a later release of these
  lines (`engines`: `^22.23.4 || ^24.22.1 || >=26.12.1`). It was 22.13. The
  earlier releases have a flaw in their built-in `fetch()` that one malicious
  HTTP response can use to stop the process (GHSA-xjj6-f33q-929c), and
  node-comfort 2.2 requires the same. Node 23 and 25 get no fix and are not
  supported. `djs-bot doctor` now fails on such a version, and `djs-bot
  init` writes the new range in the `package.json` it creates.
- **The CLI no longer loads `.env` itself.** The package already reads it
  when it is imported, and from node-comfort 2.2 that read leaves out the
  variables that can run code or weaken TLS (`NODE_OPTIONS`,
  `NODE_TLS_REJECT_UNAUTHORIZED`, `PATH`...), with a warning. The CLI loaded
  the file a second time, which brought them back. With
  `NODE_COMFORT_DOTENV=false`, nothing reads `.env`, the CLI included.

### Fixed

- **A `.env` file could run code in the bot launched by `djs-bot dev` or
  `djs-bot start`**: a `NODE_OPTIONS=--require ./x.js` in it reached the child
  process. The `.env` of a repository someone sent you can no longer do that.
  `loadEnvFile(path)`, the explicit load, still loads every variable of the
  file: call it only on a file you trust.

### Internal

- `@ix-xs/node-comfort` 2.2.0. Among its fixes, the duration parser behind
  every `timeout`, `ttl` and cooldown is now linear on any input.
- The CI tests Node 22, 24 and 26.

## 1.3.1

Discord's changes since August, read against the framework, and a review of
what the framework does with input it does not control.

### Fixed

- **A customId payload is checked like any other input.** It comes back inside
  the interaction request, and a button can outlive the code that wrote it.
  A payload that is not the list of strings `build()` writes, and a `p.number`
  value that is not a finite number, now fail to decode (`DJSBOT_E021`) instead
  of reaching the handler as an object, an array, `NaN` or `Infinity`. A
  button sent before a param was added still decodes, as before.
- **`djs-bot doctor` asks git whether `.env` is ignored.** It read the
  `.gitignore` of the current folder only, and took `.env.example` or
  `.env.local` for a rule that ignores `.env`. Every way of ignoring the file
  now counts, a parent folder's `.gitignore` included, and a `.env` already
  tracked by git fails the check.
- Development logs write the control characters of a value as escapes, so
  that text that came from a user (a forged customId, a message) cannot drive
  the terminal or fake a log line.
- The doc comments of `antiSpam()` and `maintenance()` said they cover every
  interaction. They do not see autocomplete requests, which cannot be refused
  with a message; the comments and the plugins page say so.

### Added

- **`djs-bot doctor` warns about the Node releases with the `fetch()` flaw**
  (GHSA-xjj6-f33q-929c): one malicious HTTP response can stop the process.
  It points to 22.23.4, 24.22.1 or 26.12.1, and away from Node 23 and 25,
  which get no fix.

### Documentation

- Discord's changes since August: custom statuses left out of presence
  updates for users with a private profile, the `shard` parameter that large
  bot sharding now needs on Get Current User Guilds, and the hidden channels
  that the REST channel list leaves out from 16 November 2026.
- customId params: what decodes and what does not, and why a decision that
  matters is checked against what the bot stores.
- The health server listens on every interface unless `host` is set.
- The ticket recipe no longer lets text typed by a user ping `@everyone` or a
  role.
- The recommended Node releases, next to the minimum.

### Internal

- Dependencies: discord.js 14.28 and node-comfort 2.1.1 for development,
  tsup 9, vitest 5.1; for the site, Astro 7.4 and Starlight 0.42.8. `npm
  audit` is clean in both (undici, zod, esbuild advisories).

## 1.3.0

The internals were read again next to `@ix-xs/node-comfort` 2.1, and what was
written by hand moved onto it wherever it does the same job. That removed code,
and it fixed defects that the hand-written versions had. Nothing has to change
in a bot that used 1.2 the documented way.

### Added

- **`retry()` and `timeout()` take durations as text** (`delay: "1s"`,
  `timeout(work, "5s")`), like every other option of the framework.
- **`retry()` takes a `signal`**: once it is aborted, no further attempt is
  made. Pass the `ctx.signal` of a job so that a shutdown stops the retries.
- **`timeout()` hands the work a signal** when it is given a function:
  `timeout((signal) => fetch(url, { signal }), "5s")` stops the request when
  the time is up, instead of only giving up on it.
- **A store backend can write and read in bulk.** `KVBackend` has two optional
  methods, `setMany` and `entries`. A backend that has them is asked once
  where it was asked once per key.

### Changed

- **The command line refuses what it does not understand.** An unknown option
  used to be ignored: `djs-bot deploy --dryrun` really deployed, and
  `djs-bot deploy --guild` with the id forgotten deployed everywhere. Both now
  stop with a message and a suggestion (`Did you mean --dry-run?`), and so do
  an unknown command and an option that the command does not take.
- **`--help` after a command prints the help and runs nothing.**
  `djs-bot deploy --help` used to deploy.
- **A shutdown asked by a signal always ends the process.** It exits with code
  1 when the shutdown fails, when it takes longer than 30 seconds, or when a
  second signal arrives before it is over; a failing shutdown used to leave the
  process running, and a second Ctrl+C started the shutdown a second time.
- **`djs-bot dev` and `djs-bot start` exit with code 1 when the bot was
  killed by a signal.** They used to exit with code 0, which a supervisor reads
  as a clean stop.
- **Colours only where they are displayed.** The CLI and the development logs
  wrote escape codes into files and pipes. They now write plain text there,
  keep their colours on a terminal and on the CI systems that display them, and
  follow `NO_COLOR` and `FORCE_COLOR`. The time of a development log line is
  `HH:mm:ss` in every locale.
- **`loadEnvFile(path)` gives your file the last word over `.env`.** The
  `.env` of the working directory is read when the package is imported; a file
  loaded afterwards now wins over it. The real environment still wins over
  both. Files are read with the rules of that first read: a ` # comment` after
  a value is removed, and `$NAME` is replaced unless the value is in single
  quotes.
- With SQLite, `store.setMany()` writes all its keys or none.

### Fixed

- **A job on an interval longer than 24.8 days ran without end**, about once a
  millisecond: such a delay overflows a timer. The same held for a presence
  rotation.
- **With SQLite, two namespaces whose names differ only by case shared their
  keys** in `keys()`, `entries()` and `clear()`: clearing
  `namespace("Users")` also emptied `namespace("users")`.
- **Logging a `bigint` in production threw** out of the logger (a permission
  bitfield is one), and in development a value that JSON cannot write, nested
  in a field, replaced every field of the line by `[unserialisable]`. Such
  values are now written: a bigint as text, a loop as `[Circular]`.
- The `cause` of an error was missing from the logged error.
- A permission whose name holds an acronym was misspelt in the refusal
  message: "Send TTSMessages" is now "Send TTS Messages".
- An override of a framework message containing `{constructor}` or
  `{toString}` printed a piece of JavaScript in its place.
- A malformed choice that JSON cannot write (a `bigint`) raised a bare
  `TypeError` instead of `DJSBOT_E015`.
- An autocomplete suggestion cut to 100 characters could end on half an emoji.
- `djs-bot init` and `djs-bot generate` said "Created" for a file they could
  not write, and `init` refused a `package.json` saved with a byte order mark.

### Faster

- With SQLite, `store.setMany()` is one transaction (2000 keys: about 6 ms
  where it took about 560 ms) and `store.entries()` is one query, which is
  what the audit log and the feature flags read through.
- Deploying to several servers keeps five requests in flight at all times,
  instead of waiting for each batch of five to finish.

### Documentation

- The configuration page said that nothing reads `.env` unless the CLI runs.
  It is read as soon as the package is imported: the page now says so, and
  describes how the file is parsed.

### Internal

- `@ix-xs/node-comfort` 2.1: argument parsing, colours, child processes,
  shutdown, timers, caches, `.env` loading and JSON writing go through it.

## 1.2.1

Nothing changes in how the framework behaves. The package says what it is in
the same words everywhere, and the documentation goes back to Discord's blue.

### Changed

- **One description everywhere**: "Discord bots, fully typed. A
  TypeScript-first framework on top of discord.js: typed commands, buttons and
  forms, automatic intents and deferral, i18n, jobs, a store and a CLI." It is
  the description of the package on npm, the opening of the README and the
  comment of the module.

### Documentation

- **Discord's blue instead of gold**, for the site and for its icon. The rest
  of the design stays. The blue comes in two strengths: one that is read (text,
  rules, focus rings), lighter on the dark theme and deeper on the light one to
  keep its contrast, and the blue itself for what is filled with it.
- The description of the site, shown by search engines and link previews,
  follows the package's, in English and in French.

## 1.2.0

Forms that speak the language of whoever opens them, and a documentation
site in two languages with a new home page.

### Added

- **A modal can be shown in the language of whoever opens it.** Its title and
  the label, description and placeholder of its fields were fixed when it was
  defined. `ctx.showModal(Modal, params, text)` and `Modal.build(params, text)`
  now take that text, typed from the fields of the modal
  (`ModalTextOptions`, `FieldText`). What is not given keeps its declared
  text, and the text given is checked like the declared one (`DJSBOT_E014`).

### Documentation

- **The documentation is available in French.** Every page is translated; the
  switch in the header keeps you on the same page, and a link to a section
  works in both languages.
- **A new home page.** A single centred opening, and under it a showcase to
  play with: pick a kind of feature (command, autocomplete, button, select
  menu, form, context menu, event, job), run it in a simulated Discord, and
  see which lines of the file each step comes from. The simulated Discord
  has a language switch: the sample bot answers in French or in English,
  through `nameLocalizations` and `ctx.t`. Its samples are a small
  translated bot, compiled against the package by the type tests.
- Two links of the English pages pointed at a path of the author's machine.
  The link checker now refuses anything that is not a link of the site.
- **Search opens on suggestions** instead of an empty box: the pages you last
  opened from a search, a few pages to start from, and searches to try. The
  arrow keys walk through suggestions and results, and typing goes back to the
  field.
- **The header lines up.** Search, repository, theme and menu share one box
  size and one centre line, and the menu button no longer sits on top of the
  theme switch on wide screens.
- Every heading has a link to itself.
- A new site icon, drawn from the name as the header writes it.
- A new opening line on the home page.

### Internal

- The site runs on Astro 7 and Starlight 0.42.
- Development toolchain: TypeScript 6, vitest 5, tinybench 6. TypeScript 7 has
  to wait for the build tool to support it.
- GitHub Actions: checkout 7, setup-node 7, upload-pages-artifact 5,
  deploy-pages 5.

## 1.1.1

Thirteen defects, all found by checking every page of the documentation
against the source, and the documentation itself rebuilt.

### Fixed

- **`djs-bot deploy --guild <id>` and `djs-bot clear --guild <id>` failed
  without an explicit entry file**: the guild id was taken for the entry.
  `--guild=<id>` is accepted too.
- **`retry()` did not wait between attempts.** Its defaults are now the
  documented ones: 200 ms, doubling each time, with a new `jitter` option
  (default `0.2`).
- **A component whose customId could not be decoded (`DJSBOT_E021`) left the
  user without an answer** and skipped the error hooks. It is now handled like
  any failing handler: the user is told, `onError` runs.
- **`paginate()` and `confirm()` after a first reply showed buttons that did
  nothing.** They now listen on the follow-up they send, so `confirm()` then
  `paginate()` in one handler works.
- **`flags.list(guildId)` could return the global value** where `isEnabled`
  returned the one set for the guild.
- **A required `s.member()` option could be `undefined`** when the picked user
  was not in the server. The command is now refused with a clear message
  (`notAMember`, rewordable like the others) instead of running the handler.
- An audit sink that throws synchronously no longer breaks the handler that
  recorded the entry.
- `djs-bot dev` and `djs-bot start` exit with code 1 when there is no entry
  file, instead of printing an error and reporting success.
- `health.onError` given to `defineBot` was never called.
- A job with an unknown `timezone` now fails when it is defined
  (`DJSBOT_E080`), and a job that cannot be evaluated no longer stops the
  clock for the other cron jobs.
- Two context-menu commands with the same name raise `DJSBOT_E010` (duplicate
  command) rather than `DJSBOT_E011` (duplicate component).
- `isShardChild()` returned `true` in the manager process once the manager
  existed.
- A `RegExp` trigger with the `g` flag lost its capture groups in `ctx.match`.
- The hints of `DJSBOT_E030`, `DJSBOT_E031` and `DJSBOT_E041` describe what
  actually raises them.
- Two services registered under the same token now log a warning (the last
  one is still used).

### Changed

- **Test harness:** what a native select resolved is passed as
  `resolved: { users, members, roles, channels }`. The top-level `roles` input
  is the role ids of the invoking member, as in every other harness call.
  `users`, `members` and `channels` at the top level still work.

### Documentation

- **One page per topic.** The site documented everything twice, once as a guide
  and once as a reference. Both are merged: 58 pages instead of 82, grouped by
  what you are trying to do (Basics, Commands, Components, Events,
  Architecture, Data, Messages, Production). Every page has the same shape: a
  first example, one section per need, a reference, limits and errors.
- Every old address redirects to its new page. `/api/errors/` did not move.
- The pages were checked against the source while merging, which corrected a
  number of statements (how `.env` is read, who calls `bot.start()`, when
  `DJSBOT_E041` is raised, and more) and surfaced the defects fixed above.
- **A new design**: graphite and gold, editorial type, the section a page
  belongs to above its title, numbered sections, tables that scroll on a
  phone instead of breaking words, and motion only where it explains something.
- `USAGE.md` is now the table of contents of the site rather than a second
  copy of it.

## 1.1.0

A large, backwards-compatible release: the new modal components of discord.js
14.27, automatic deferral, a framework that can speak your language, a store
with atomic counters - and a full audit that fixed a dozen real defects.

**Requirements changed:** Node **22.13+** and discord.js **14.27+** (the previous
peer range, `^14.16.0`, was wrong: Components V2 already needed 14.19).

### Added

- **Modern modals.** `field` now covers every component a modal can hold:
  `field.select`, `field.users`, `field.roles`, `field.channels`,
  `field.mentionables`, `field.files` (upload), `field.radio`,
  `field.checkboxes`, `field.checkbox` and `field.text` (a block of markdown),
  on top of `short` and `paragraph`. Every field takes a `description`.
  `ctx.fields` is typed per kind: a string, an array, a `Collection`, a boolean.
- **`ctx.showModal(Modal, params?)`** on command, context-menu, button and select
  contexts. The params are checked against the modal's declaration.
- **Automatic deferral.** `defer: true | "ephemeral" | "update" | { after, ... }`
  on any definition, or `defineBot({ defaults: { defer: true } })` for all of
  them. A handler that has not answered after 2 s is acknowledged for you; a fast
  one is left alone. Deferral and replies share one queue, so they cannot collide.
- **`defineBot({ messages })`.** Every sentence the framework shows (guard
  refusals, the generic error, the `confirm()` buttons) can be reworded or
  translated, with a template string or a function receiving the `ctx`.
  `ctx.say(key, vars)` renders one from your own code.
- **`defineBot({ theme })`** sets the colours of the semantic replies.
- **`ctx.reply.warn`, `ctx.reply.ephemeral`, `ctx.reply.fetch`, `ctx.reply.delete`**,
  plus `ctx.channelId`.
- **Store:** `increment`, `update` (both safe under concurrency), `getMany`,
  `setMany`, `entries`, `size` and `close`. `createStore(backend)` builds a full
  store from four methods, which is now the way to write an adapter.
- **Typed services with no setup.** `ctx.services.store`, `.audit` and `.flags`
  are typed out of the box, and the `deps` a `defineService` factory receives are
  typed from your `ServiceMap`. `defineService({ dispose })` releases a service
  on shutdown, in reverse order of creation.
- **Guards:** `hasRole`, `guildOwnerOnly`, and the combinators `anyOf` and `not`.
- **Jobs:** macros (`@hourly`, `@daily`, ...), month and weekday names
  (`0 9 * * MON-FRI`), `7` for Sunday, standard day-of-month/day-of-week
  semantics, `shard: "first"` to run once on a sharded bot, and
  `ctx.correlationId`.
- **Intents:** `intents: { add, remove }` adjusts the automatic selection instead
  of replacing it. The autopilot now knows polls, auto moderation, soundboard,
  stage and thread-member events.
- **`defineBot({ client })`** passes any other option to the discord.js `Client`
  (`allowedMentions`, `sweepers`, `makeCache`, ...).
- **`env.number`, `env.boolean`, `env.list`.**
- **`p.oneOf("a", "b")`** types a customId param as a union.
- **`ui.poll`, `ui.premiumButton`**, and `ui.container({ accent, spoiler }, ...)`.
- **Metrics:** components, modals, autocompletes, guard rejections, handler
  latency, gateway ping and memory. `GET /metrics?format=prometheus` serves the
  Prometheus text format; `bot.stats()` returns the counters in code.
- **`describeInteraction(interaction)`** gives a kind and a readable name, for
  logging and metrics. `afterInteraction` hooks receive `{ durationMs }`.
- **Test harness:** `subcommand`/`group`, `userCommand`, `messageCommand`,
  `autocomplete`, `job`, and `permissions`, `botPermissions`, `roles`,
  `channelId`, `messages` inputs to exercise the guards for real.
- **CLI:** `init` generates a complete project (tsconfig, `.env.example`,
  `.gitignore`, `package.json`, a typed `ServiceMap` stub); `doctor` checks the
  discord.js version, the token's shape, the ids and that `.env` is git-ignored;
  `explain --json`; `generate plugin`; `version` prints the three versions a bug
  report needs.
- **`fileTypes`** on `s.attachment` and `field.files` restricts what a user may
  upload (`"image"`, `"video"`, `"audio"` or extensions), as Discord now allows.
- **Discord's limits are checked when you define things**, not when you deploy.
  `defineCommand` rejects a description outside 1-100 characters, more than 25
  options or choices, `choices` with `autocomplete`, an impossible range, a
  command over 8000 characters; `deploy` rejects a scope with too many commands;
  `defineModal` rejects a label, description, placeholder or value that is too
  long. Each failure names the field.
- **`isHiddenChannel(channel)`** recognises the channels Discord obfuscates for
  bots from November 16, 2026.
- Three error codes: `DJSBOT_E014` (invalid modal), `DJSBOT_E015` (invalid
  command) and `DJSBOT_E080` (invalid job schedule), all raised when the
  definition is created.
- `npm run live` runs the framework against the real Discord API (deploy diff,
  gateway, message payloads), and `examples/playground` is a bot that checks
  itself as you click through it.
- The antiSpam plugin accepts `allow` (ids that are never limited).
- **Autocomplete that depends on the other options.** The handler's `ctx` gains
  `options` (what the user has already filled in, by option name), `guildId` and
  `channelId`. `harness.autocomplete` takes the same `options`.
- **Autocomplete answers Discord cannot refuse.** One invalid suggestion used to
  make Discord reject the whole list. Names over 100 characters are now cut,
  values take the type of the option (numbers for `s.integer` / `s.number`),
  and what cannot be made valid is left out, with one warning per option.
  `toAutocompleteChoices()` exposes that logic.
- **Every option shows its description in the editor.** Each property you can
  type in a `define*()` call, in `s.*`, `field.*`, `ui.*` or read on a context
  now carries a doc comment, so hovering or completing explains it.
- **The docs list every export.** A new "All exports" page is generated from the
  source (`npm run docs:api`) and a test keeps it up to date.
- **VS Code snippets** for the 1.1 building blocks: `dauto`, `dslow`, `dform`,
  `dselectuser`, `dguard`, `dconfirm`, `dpaginate`, `dtest`.

### Changed

- **Middleware now wraps the guards.** `beforeInteraction` runs before the guards
  rather than after them, so a plugin can stop an interaction ahead of everything
  (maintenance mode) and time the whole of it. `afterInteraction` is no longer
  called when a guard refused.
- **`hasPermission` and `botHasPermission` are channel-aware.** They read the
  permissions Discord computed for the channel of the interaction, overwrites
  included, and name only what is missing ("Ban Members").
- **`onError` hooks see everything.** Errors thrown by event listeners, triggers
  and jobs now reach `defineBot({ onError })` and plugin `onError` hooks (without
  a `ctx`). They used to be logged only.
- **Registration is idempotent.** The same definition may be auto-discovered and
  listed in a `defineFeature` bundle; it is registered once.
- `inGuild()` relies on `guildId`, so it also passes for user-installed apps used
  in a server the bot is not a member of. `ctx.member` is `null` there instead of
  a raw API object typed as a `GuildMember`.
- `dmPermission` is marked deprecated, as Discord replaced it with `contexts`.
- **`autocomplete: true` leaves the answer to you.** The framework used to
  answer such an option with an empty list, which made the documented use (your
  own `interactionCreate` listener) impossible. Give the option a handler to
  have the framework answer.
- **Routing is about twice as fast.** An interaction now costs the framework
  roughly 4 µs end to end, down from 9 (p99 from 40 µs to 10): the reply helpers
  are built once per class rather than as a closure set per interaction, and
  correlation ids come from a counter instead of a random generator. Measured by
  the new `npm run bench:dispatch`.
- Command, subcommand and option names accept Discord's full alphabet (Thai and
  Devanagari included).
- Feature files are imported concurrently (registration order stays
  alphabetical), and per-guild deployments are reconciled a few at a time.
- Upgraded to `@ix-xs/node-comfort` 2.0 (prototype-pollution fix included).
- `KVStore` gained required methods. A custom adapter written for 1.0 keeps
  working at runtime (it is wrapped), but a TypeScript `implements KVStore` needs
  `createStore()` or the new methods.
- `BotError.docs` points at the error's entry on the documentation site.

### Fixed

- **Select menu options accept an emoji as text.** `Menu.build(params, { options })`
  refused `emoji: "💻"` at compile time although it works; the option type now
  matches what discord.js accepts.
- A malformed `choices` entry in plain JavaScript raised a raw `TypeError`; it is
  now a `DJSBOT_E015` that shows the entry.
- **`djs-bot init` after `npm init` produced a project that did not compile.**
  The existing `package.json` was left as CommonJS while the starter uses ES
  modules. `init` now completes it: missing scripts are added, and it is switched
  to `"type": "module"` when the project has no code yet.
- **Commands were redeployed on every start.** The diff took Discord's defaults
  (`dm_permission`, `integration_types`) and missing localization maps for
  changes, so untouched and localized commands were pushed again each time.
- **In a guild scope, any command setting `contexts` or `integrationTypes` was
  redeployed every time**, which is every restart in development. Discord drops
  those fields from guild commands, so they could never match what came back.
  Found by running the deployer against the live API.
- **Deploying failed for apps with Activities**, whose Entry Point command must
  be carried over in a bulk overwrite.
- **Optional options declared before required ones were rejected by Discord.**
  Required options are now sent first, whatever the declaration order.
- **Memory grew for the lifetime of the process** in `cooldown()`, in
  `RateLimiter` (and so in `antiSpam` and `rateLimit`) and in trigger cooldowns:
  one entry per user, never removed. Expired entries are now swept.
- **Expired store keys were never purged** unless read again, in memory and in
  SQLite, and `keys()` returned them.
- **`ctx.update(...)` threw after `ctx.update.defer()`.** It now edits the
  message once the interaction was acknowledged.
- **A `*.guard.ts` file crashed the loader** (`DJSBOT_E060`): the suffix was
  matched although a guard is not a definition. `.plugin` is now discovered.
- **An invalid job schedule surfaced as an unhandled rejection** when the bot
  became ready. It now fails in `defineJob`.
- **A cron job could fire up to 15 seconds late.** Jobs fire at the top of the
  minute.
- **A service factory that threw looked like a dependency cycle** on the next
  resolution.
- **`await ctx.services` or logging it threw `DJSBOT_E031`.**
- **Plugins received an empty `app.config`.** They get the real configuration.
- A trigger whose RegExp is sticky (`y`) could skip messages, as the pattern kept its position between them.
- Two concurrent `bot.load()` calls raced and failed with a duplicate-name error.
- Auto-deploy ran on every shard instead of once.
- **On Windows, the CLI could abort with a libuv assertion** when it exited right
  after talking to Discord, most visibly when a deploy failed. Closing the
  connection pool was not enough: the sockets finish closing a few milliseconds
  later. The CLI now waits for that, on every exit path.
- A failed `deploy` or `clear` explains the usual causes (rejected token, bot
  missing from the server or invited without `applications.commands`, daily
  creation limit) instead of printing the raw API error alone.

## 1.0.0

First **stable** release. The API is now considered stable and follows semver.
Consolidates the beta line and adds the improvements below, all shaped by building
two real bots on top of the framework (a full showcase bot and a production
community bot).

### Added

- **`paginate` supports full payload pages, including Components V2.** A page can
  be an `EmbedBuilder` **or** a `{ content?, embeds?, components?, files?, flags? }`
  payload - so you can paginate `ui.container(...)` / `MessageFlags.IsComponentsV2`
  messages, not just embeds. The nav row is appended for you. Exports `Page` /
  `PagePayload`, and `ContainerChild` (the accepted `ui.container` child type).

### Changed

- **`flags` reuses the bot's `store` by default.** `defineBot({ store, flags: {
  defaults } })` now shares the store automatically - no need to pass it twice.
- **`loggerAuditSink()` takes no required argument** - it defaults to a logger,
  so `audit: { sinks: [loggerAuditSink()] }` just works.

### Fixed

- **Deploy diff now sees nested subcommands.** The change-detector only
  canonicalised top-level options, so editing a **subcommand's** option (adding
  one, changing its description) was invisible and **never deployed**. It now
  recurses through subcommands and groups.
- **SQLite store namespaces are isolated even with `_`/`%` in the name.** `keys()`
  and `clear()` used `LIKE '<prefix>%'` without escaping SQL wildcards, so a
  namespace like `store.namespace("a_b")` could read/clear another namespace's
  keys. Wildcards are now escaped.
- **Errors are no longer lost in logs.** `logger.error({ err }, …)` serialised the
  nested `Error` as `{}` (message and stack gone) in both JSON and pretty output.
  Errors anywhere in the log fields are now serialised properly (incl. `BotError`'s
  `code`/`hint`).
- **The health server can't crash the bot.** A port conflict (`EADDRINUSE`) emitted
  an unhandled `error` that took the whole process down; it's now reported and
  non-fatal.
- **A failing audit sink can't break a command.** `ctx.audit(...)` used
  `Promise.all`, so one throwing sink propagated into the handler; it's now
  best-effort (`allSettled`).
- **`djs-bot deploy` / `clear` exit cleanly on Windows.** They no longer throw a
  libuv assertion (`!(handle->flags & UV_HANDLE_CLOSING)`) on exit: the HTTP
  connection pool is closed and REST timers stopped before the process exits.
- **`deploy` warns about the dev-mirror duplicate footgun.** When a dev guild is
  configured, a global deploy now reminds you those commands are also mirrored in
  the dev guild (from `djs-bot dev`) and shows how to clear them.

### Added (validation & DX)

- **Definition-time validation.** `defineCommand`/`subcommand` reject invalid
  slash/option/subcommand/group names (`DJSBOT_E012`); component builders reject
  empty ids or ids containing the reserved `$` separator (`DJSBOT_E013`) - instead
  of a cryptic Discord 400 or a component that silently never routes.
- **`ownerOnly()` uses `defineBot({ owners })`.** Called with no arguments it now
  falls back to the configured owner ids (previously the `owners` config was
  unused). `ctx.owners` is exposed too.
- **Coded errors for missing credentials.** Starting without a token throws
  `DJSBOT_E001`; deploying without a client id throws `DJSBOT_E002`.

## 1.0.0-beta.3

> ⚠️ **Beta / real-world testing.** Published under the `beta` npm tag
> (`npm i @ix-xs/djs-bot@beta`).

### Fixed

- **`paginate` / `confirm` / any component collector now work.** The interaction
  router replied "This button/menu/form is no longer available." to any component
  whose customId didn't match a registered handler - which *acknowledged* the
  interaction and stole it from self-managed collectors (`paginate`, `confirm`,
  `awaitMessageComponent`, `awaitModalSubmit`), so their `interaction.update()`
  failed with `10062 Unknown interaction`. Unmatched components/modals are now
  left untouched (a debug log) so the owning collector can respond. A genuinely
  orphaned component simply falls through to Discord's default, as elsewhere.

## 1.0.0-beta.2

> ⚠️ **Beta / real-world testing.** Published under the `beta` npm tag
> (`npm i @ix-xs/djs-bot@beta`).

### Fixed

- **`ui.container(...)` typing.** It accepted only `AnyComponentBuilder` (action-row
  children) even though it builds a Components V2 container from display builders.
  `ui.container(ui.text(...), ui.section(...), ...)` now type-checks. Added a
  `ContainerChild` export for the accepted union.
- **Feature/plugin `requires` now recognises config-provided services.** A feature
  declaring `requires: ["store"]` (or `"audit"` / `"flags"`) failed contract
  validation with `DJSBOT_E040` even though the bot provided them, because the
  check only inspected `registry.services` and not container-registered values.
  It now also consults the DI container.

## 1.0.0-beta.1

> ⚠️ **Beta / real-world testing.** Published under the `beta` npm tag
> (`npm i @ix-xs/djs-bot@beta`).

### Fixed

- **Loader now runs the `init` starter (and any project) under `tsx`.** When the
  framework resolved to its CommonJS build (which is what `tsx` / `node --import
  tsx` does), `await import()` of a feature file double-wrapped the definition as
  `{ default: { __esModule: true, default: <def> } }`. The loader only unwrapped
  one level, so every discovered file looked empty and threw
  `DJSBOT_E060 - matched a convention suffix but exports no define*() result`.
  `collectDefinitions` now descends through the interop wrapper (and nested
  arrays). Fixes a hard crash on `npx djs-bot dev` right after `npx djs-bot init`.
- **`explain` / `deploy` / `doctor` / `clear`** hit the same interop wrapper on
  the entry file and failed with *"must default-export a bot from defineBot()"*.
  A shared `interopDefault` helper now unwraps the entry the same way.
- **`init` starter** no longer emits the removed `deploy.mode` field; it scaffolds
  `deploy: { devGuildId: env.optional("DISCORD_DEV_GUILD") }`.
- **`doctor`** now checks for Node >= 22 (matching `engines`), not >= 20.

### Changed

- **Requires Node >= 22.** A dependency (`@ix-xs/node-comfort`) loads the built-in
  `node:sqlite`, which does not exist on Node 20. `engines`, the CI matrix and the
  docs were updated. (This also corrects the `beta.0` tarball, which wrongly
  advertised `>= 20`.)

## 1.0.0-beta.0

> ⚠️ **Beta / real-world testing.** Published under the `beta` npm tag
> (`npm i @ix-xs/djs-bot@beta`). The API is close to stable but may still change,
> and bugs are expected. Pin an exact version and report issues.

Complete rewrite - from a component-composition toolkit into a full,
production-minded bot framework. **Breaking:** the entire API is new (previous
published line was `0.1.4`).

### Added

- **`defineBot`** orchestrator with an explicit lifecycle: discover → validate →
  resolve DI → connect → route → drain → shutdown.
- **Typed slash commands** (`defineCommand`) with the `s` option builders and a
  fully-typed `ctx.options`.
- **Subcommands & groups** - `subcommand()` helper with per-subcommand typed
  options; automatic routing (no `getSubcommand()` switch) and nested deploy JSON.
- **Context menu commands** - `defineUserCommand` / `defineMessageCommand` with
  `ctx.targetUser` / `ctx.targetMember` / `ctx.targetMessage`, deployed as the
  correct application-command type.
- **Install & interaction contexts** - `integrationTypes` (`"guild"`/`"user"`)
  and `contexts` on every command type, for user-installable apps; emitted as
  `integration_types`/`contexts` and diffed on deploy.
- **Message triggers** - `defineTrigger` auto-responders (keyword / RegExp /
  predicate) with per-author cooldowns; message intents derived automatically.
- **Formatting helpers** - `mention.*`, `emoji.*`, `timestamp`, `allowedMentions`.
- **`ui` builders** - terse factories for action rows and Components V2
  (container, section, text, separator, gallery, thumbnail, file, linkButton).
- **Smart caching** - `TTLCache` / `createCache` (TTL + LRU + single-flight +
  stale-while-revalidate) and `resolve.*` cache-first entity fetching.
- **Autocomplete** - per-option async `autocomplete` handlers (string/integer/
  number, incl. inside subcommands) with automatic routing and error handling.
- **Native select menus** - `defineUserSelect` / `defineRoleSelect` /
  `defineChannelSelect` / `defineMentionableSelect`, with `ctx.users` /
  `ctx.members` / `ctx.roles` / `ctx.channels` resolved for you.
- **Command localizations** - `nameLocalizations` / `descriptionLocalizations`
  on commands, options, subcommands and context menus (part of the deploy diff).
- **Sharding** - `sharding: "auto" | true | { totalShards, mode, respawn }`; the
  manager spawns shard children automatically, `bot.client.shard` for cross-shard.
- **Pagination & dialogs** - `paginate()` (nav buttons + collector, eager or lazy
  pages) and `confirm()` (yes/no → boolean), self-managed, no global handler.
- **Presence** - `presence`, `presenceRotation`, and runtime `bot.setPresence()` /
  `bot.setActivity()`.
- **Asset URLs** - `assets.avatar/banner/guildIcon/guildBanner/guildSplash/emoji`.
- **Voice-state helpers** - `voice.channelOf/isConnected/membersIn/move/
  disconnect/mute/deafen` (no `@discordjs/voice` dependency).
- **Internationalisation** - `createI18n` + `i18n` config; `ctx.t(key, vars)` /
  `ctx.locale` per user, with nested keys, `{var}` interpolation, `{count}`
  pluralization and locale fallback.
- **Persistence** - async `KVStore` with `memoryStore()` and `sqliteStore()`
  adapters (TTL, `namespace()`, `getOrSet()`), `defineStore`, and a `store`
  config auto-registered as `ctx.services.store`.
- **Resilience** - `rateLimit` guard + `createRateLimiter`, `createCircuitBreaker`
  (`CircuitOpenError`), and `retry` / `timeout` helpers.
- **Audit trail** - `createAuditLog` with memory/store/logger sinks, filtered
  `query()`, `ctx.audit(action, details)`, and optional auto-recording of
  commands; registered as the `audit` service.
- **Feature flags** - `createFeatureFlags` (global + per-guild overrides over a
  `KVStore`), the `featureEnabled()` guard, and a `flags` service.
- **Health & metrics** - `startHealthServer` / `health` config exposing
  `/healthz`, `/readyz` and `/metrics` (interaction/command/error counts,
  uptime, guilds, shard).
- **Typed customId router** - `defineButton` / `defineSelectMenu` / `defineModal`
  encode/decode typed params into the customId (`p` codecs, `field` builders),
  with a hard 100-char guard (`DJSBOT_E020`).
- **Intent autopilot** (`intents: "auto"`) - derives gateway intents & partials
  from your events and warns about privileged intents.
- **Error boundaries** - every interaction is wrapped, logged with a correlation
  id, and always answered.
- **Command diff deployer** - `djs-bot deploy` pushes only what changed, with
  `--dry-run`. **Per-command scoping**: a command with no `guilds` is global; a
  command listing `guilds: [...]` deploys only to those servers. Mix global and
  server-specific commands freely (and target multiple guilds); each target is
  diffed and pushed independently. `djs-bot explain` prints the full plan.
  Deployment is **declarative**: adds/updates/**removes** automatically to match
  your code. Guilds you stop targeting are **auto-pruned** (tracked in a
  gitignored `.djs-bot/deploy-state.json`). New `djs-bot clear`
  (`--global`/`--guild`) and `bot.clear()` wipe a scope entirely.
- **Guards** - composable preconditions (`inGuild`, `hasPermission`,
  `botHasPermission`, `inChannel`, `ownerOnly`, `cooldown`, custom `guard()`).
- **Lightweight DI** (`defineService`) with explicit deps and an augmentable
  `ServiceMap`.
- **Jobs** (`defineJob`) with cron + duration schedules, concurrency limits and
  an abort signal on shutdown.
- **Plugins** (`definePlugin`) and **features** (`defineFeature`) with a
  validated capability graph (`requires` / `provides` / `conflicts`).
- **Structured logger**, typed **config** (`env`, `.env` loading), and coded
  errors (`BotError`, `DJSBOT_Exxx`).
- **CLI** `djs-bot`: `dev`, `start`, `deploy`, `doctor`, `explain`, `generate`,
  `init`.
- **Test harness** (`@ix-xs/djs-bot/testing`) to invoke handlers with no token
  and no network.
- Dual **ESM/CJS** build with generated `.d.ts`, Node ≥ 20, discord.js v14 as a
  peer dependency.

### Correctness & packaging

- **Type-correct `required`** - `s.string({ required: true })` (and every option
  builder) now makes `ctx.options.<name>` non-optional, via overloads that also
  keep inline `autocomplete` callbacks fully typed.
- **Dual-package types** - `exports` map now serves ESM type declarations
  (`.d.mts`) to ESM importers and CJS (`.d.ts`) to CJS importers; verified green
  by `@arethetypeswrong/cli` for node10, node16 (CJS & ESM) and bundler, for both
  `@ix-xs/djs-bot` and `@ix-xs/djs-bot/testing`.
- **CommonJS feature files** - the loader de-duplicates the `default` /
  `module.exports` aliasing so `module.exports = defineCommand(...)` in a plain
  `.js` project loads exactly once.
- Verified end to end in real consumer projects: JS (CommonJS `require`), JS
  (ESM `import`), TS (`NodeNext`), and TS (`Bundler`).

### Tests, examples & CI

- **Type-level tests** (`npm run test:types`) that assert the public type
  contracts - including that `required: true` yields non-optional options - so
  the typing paradigm can't silently regress.
- **35 unit tests** across customId, harness, commands, i18n, stores, resilience,
  audit, flags, and the health server (real HTTP requests).
- **Examples** for TypeScript (`examples/minimal`), plain JavaScript
  (`examples/javascript`), and a full production wiring (`examples/production`:
  sharding + health + store + audit + flags + i18n + presence + an economy
  feature using pagination).
- **CI** (`.github/workflows/ci.yml`) runs typecheck, type tests, build and unit
  tests on Node 20 & 22, plus `@arethetypeswrong/cli` to guard the published
  types. Aggregate `npm run check` script.

### Ecosystem

- **Official plugins** at the `@ix-xs/djs-bot/plugins` subpath: `antiSpam`,
  `commandLogger`, `errorReporter`, `maintenance` - with tests.
- **VS Code snippets** (`editors/vscode`) for every `define*` block, in TS & JS.
- **Docs site** (`docs/`) - Astro Starlight, with the Guide auto-generated from
  `USAGE.md` and a GitHub Pages deploy workflow.
- **Benchmarks** (`benchmarks/`, `npm run bench`) for the loader and routing hot
  paths - per-interaction routing overhead measures ~1.4 µs.
- **Lean package** - no source maps shipped (only `dist` + docs files), ~168 kB
  tarball. Verified end to end in a fresh consumer: CJS `require`, ESM `import`,
  TS `NodeNext`, the CLI, and the `/plugins` and `/testing` subpaths.

[1.0.0]: https://www.npmjs.com/package/@ix-xs/djs-bot
