/**
 * Interactive helpers built on top of an interaction: paginated messages, a
 * yes/no confirmation dialog, and a low-level component waiter. Each one manages
 * its own buttons and collector, so you never wire a global handler for them.
 *
 * Pages can be plain embeds *or* full payloads - including Components V2
 * (`ui.container(...)` with `MessageFlags.IsComponentsV2`) - so a paginated
 * message looks exactly like any other message you build.
 *
 * @module pagination
 */
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  EmbedBuilder,
  MessageFlags,
  type BaseMessageOptions,
  type ButtonInteraction,
  type InteractionEditReplyOptions,
  type InteractionReplyOptions,
  type Message,
  type MessageFlagsResolvable,
  type InteractionUpdateOptions,
} from "discord.js";
import comfort from "@ix-xs/node-comfort";
import { SEND, flagBits, type BaseContext } from "./context.js";
import { messageFor } from "./messages.js";
import { durationMs } from "./duration.js";

/**
 * A single page. Either an {@link EmbedBuilder} (rendered as `embeds: [page]`), or
 * a full message payload - `content`, `embeds`, `components` (action rows *or*
 * Components V2 builders), `files`, and `flags` (e.g. `MessageFlags.IsComponentsV2`).
 * The navigation row is appended to `components` for you.
 */
export type Page = EmbedBuilder | PagePayload;

/** A full-payload page (see {@link Page}). */
export type PagePayload = Pick<BaseMessageOptions, "content" | "embeds" | "components" | "files"> & {
  /** Message flags, e.g. `MessageFlags.IsComponentsV2` for a Components V2 page. */
  flags?: MessageFlagsResolvable;
};

/** Options for {@link paginate}. */
export interface PaginateOptions {
  /** The pages: an array, or a builder called with the page index. */
  pages: Page[] | ((index: number) => Page | Promise<Page>);
  /** Total page count (required when `pages` is a function). */
  count?: number;
  /** Page to start on (default `0`). */
  startPage?: number;
  /** How long the controls stay active (default `"2m"`). */
  timeout?: string | number;
  /** Send as an ephemeral message. */
  ephemeral?: boolean;
  /** Show ⏮ / ⏭ first & last buttons (default `true`). */
  showFirstLast?: boolean;
  /** Show the `page x / y` counter button (default `true`). */
  showCounter?: boolean;
  /** Restrict controls to specific user ids (default: the invoking user only). */
  allowedUsers?: string[];
}

function navRow(nonce: string, page: number, total: number, opts: PaginateOptions): ActionRowBuilder<ButtonBuilder> {
  const btn = (suffix: string, emoji: string, disabled: boolean) =>
    new ButtonBuilder().setCustomId(`${nonce}:${suffix}`).setEmoji(emoji).setStyle(ButtonStyle.Secondary).setDisabled(disabled);

  const row = new ActionRowBuilder<ButtonBuilder>();
  if (opts.showFirstLast !== false) row.addComponents(btn("first", "⏮️", page === 0));
  row.addComponents(btn("prev", "◀️", page === 0));
  if (opts.showCounter !== false) {
    row.addComponents(
      new ButtonBuilder().setCustomId(`${nonce}:count`).setLabel(`${page + 1} / ${total}`).setStyle(ButtonStyle.Primary).setDisabled(true),
    );
  }
  row.addComponents(btn("next", "▶️", page === total - 1));
  if (opts.showFirstLast !== false) row.addComponents(btn("last", "⏭️", page === total - 1));
  return row;
}

/**
 * Merges a page with the nav row into a payload usable for both reply and update.
 * Exported for testing.
 */
export function toPayload(page: Page, nav: ActionRowBuilder<ButtonBuilder> | null, extraFlags: number): InteractionReplyOptions {
  const payload: InteractionReplyOptions =
    page instanceof EmbedBuilder ? { embeds: [page] } : { ...(page as InteractionReplyOptions) };

  const existing = (payload.components ?? []) as unknown[];
  payload.components = (nav ? [...existing, nav] : existing) as InteractionReplyOptions["components"];

  const pageFlags = (page instanceof EmbedBuilder ? 0 : flagBits(page.flags)) | extraFlags;
  if (pageFlags) payload.flags = pageFlags as InteractionReplyOptions["flags"];
  return payload;
}

/**
 * Sends the message the controls live on, and returns it. When the interaction
 * was already answered, the message goes out as a follow-up: the collector has
 * to listen on that follow-up, not on the first reply.
 */
async function send(ctx: BaseContext, payload: InteractionReplyOptions): Promise<Message> {
  const direct = (ctx.reply as { [SEND]?: (options: InteractionReplyOptions) => Promise<Message> })[SEND];
  if (direct) return direct(payload);
  // A hand-built context.
  if (ctx.interaction.replied) return ctx.interaction.followUp(payload);
  await ctx.reply(payload);
  return ctx.interaction.fetchReply();
}

/**
 * Sends a paginated message with prev/next (and first/last) controls, updating in
 * place as the user navigates and disabling the controls on timeout.
 *
 * @example
 * // Embeds
 * await paginate(ctx, { pages: [embed1, embed2, embed3], timeout: "5m" });
 * @example
 * // Components V2
 * await paginate(ctx, {
 *   pages: cards.map((c) => ({ flags: MessageFlags.IsComponentsV2, components: [c] })),
 * });
 */
export async function paginate(ctx: BaseContext, options: PaginateOptions): Promise<void> {
  const total = Array.isArray(options.pages) ? options.pages.length : (options.count ?? 0);
  if (total === 0) throw new Error("paginate() needs at least one page.");

  const getPage = async (i: number): Promise<Page> =>
    Array.isArray(options.pages) ? options.pages[i]! : options.pages(i);

  const nonce = comfort.id.nano(8);
  let page = Math.min(Math.max(options.startPage ?? 0, 0), total - 1);
  const extraFlags = options.ephemeral ? MessageFlags.Ephemeral : 0;

  const first = toPayload(await getPage(page), total > 1 ? navRow(nonce, page, total, options) : null, extraFlags);
  if (total <= 1) return void (await ctx.reply(first));

  const message = await send(ctx, first as InteractionReplyOptions);
  const allowed = new Set(options.allowedUsers ?? [ctx.user.id]);

  const collector = message.createMessageComponentCollector({
    componentType: ComponentType.Button,
    time: durationMs(options.timeout, 120_000),
    filter: (i) => i.customId.startsWith(`${nonce}:`) && allowed.has(i.user.id),
  });

  collector.on("collect", async (i: ButtonInteraction) => {
    const action = i.customId.slice(nonce.length + 1);
    if (action === "first") page = 0;
    else if (action === "prev") page = Math.max(0, page - 1);
    else if (action === "next") page = Math.min(total - 1, page + 1);
    else if (action === "last") page = total - 1;
    try {
      // No ephemeral flag on update - the message's flags are already established.
      await i.update(toPayload(await getPage(page), navRow(nonce, page, total, options), 0) as InteractionUpdateOptions);
    } catch (error) {
      // Nobody awaits this listener: a page that cannot be built or sent must
      // not surface as an unhandled rejection.
      ctx.logger.error({ err: error, page }, "paginate() could not show a page");
    }
  });

  collector.on("end", async () => {
    const disabled = navRow(nonce, page, total, options);
    for (const b of disabled.components) b.setDisabled(true);
    try {
      const payload = toPayload(await getPage(page), disabled, 0) as InteractionEditReplyOptions;
      await ctx.interaction.editReply({ ...payload, message });
    } catch {
      /* the message, or the interaction, is gone */
    }
  });
}

/** Options for {@link confirm}. */
export interface ConfirmOptions {
  /** The question text. */
  content?: string;
  /** Or an embed to show instead of/with the text. */
  embed?: EmbedBuilder;
  /** Confirm button label (default `"Confirm"`). */
  confirmLabel?: string;
  /** Cancel button label (default `"Cancel"`). */
  cancelLabel?: string;
  /** How long to wait (default `"1m"`). */
  timeout?: string | number;
  /** Send as ephemeral (default `true`). */
  ephemeral?: boolean;
}

/**
 * Shows a yes/no dialog and resolves to the user's choice (or `false` on timeout).
 *
 * @example
 * if (await confirm(ctx, { content: "Delete everything?" })) await wipe();
 */
export async function confirm(ctx: BaseContext, options: ConfirmOptions = {}): Promise<boolean> {
  const nonce = comfort.id.nano(8);
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId(`${nonce}:y`).setStyle(ButtonStyle.Success).setLabel(options.confirmLabel ?? messageFor(ctx, "confirm")),
    new ButtonBuilder().setCustomId(`${nonce}:n`).setStyle(ButtonStyle.Danger).setLabel(options.cancelLabel ?? messageFor(ctx, "cancel")),
  );

  const payload: InteractionReplyOptions = { components: [row] };
  if (options.content) payload.content = options.content;
  if (options.embed) payload.embeds = [options.embed];
  if (options.ephemeral !== false) payload.flags = MessageFlags.Ephemeral;
  const message = await send(ctx, payload);
  const picked = await message
    .awaitMessageComponent({
      componentType: ComponentType.Button,
      time: durationMs(options.timeout, 60_000),
      filter: (i) => i.customId.startsWith(`${nonce}:`) && i.user.id === ctx.user.id,
    })
    .catch(() => undefined); // nobody clicked in time, or the message is gone
  for (const b of row.components) b.setDisabled(true);
  // Greying the buttons out is cosmetic: when it fails, the answer still counts.
  const settle = picked ? picked.update({ components: [row] }) : ctx.interaction.editReply({ components: [row], message });
  await settle.catch(() => undefined);
  return picked?.customId.endsWith(":y") ?? false;
}
