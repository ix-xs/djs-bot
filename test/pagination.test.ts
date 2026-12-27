import { describe, it, expect, vi } from "vitest";
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, MessageFlags } from "discord.js";
import { confirm, paginate, toPayload, type PagePayload } from "../src/pagination.js";
import { createResponder } from "../src/context.js";
import { fakeInteraction, methods } from "./fakes.js";

const nav = () => new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setCustomId("n:next").setLabel(">").setStyle(ButtonStyle.Secondary));

describe("paginate payload merging", () => {
  it("renders an embed page as embeds + the nav row", () => {
    const embed = new EmbedBuilder().setTitle("hi");
    const payload = toPayload(embed, nav(), 0);
    expect(payload.embeds).toEqual([embed]);
    expect(payload.components).toHaveLength(1);
    expect(payload.flags).toBeUndefined();
  });

  it("appends the nav row to a Components V2 payload page and keeps its flags", () => {
    const container = new ActionRowBuilder<ButtonBuilder>();
    const page: PagePayload = { components: [container], flags: MessageFlags.IsComponentsV2 };
    const payload = toPayload(page, nav(), 0);
    // original component + nav row
    expect(payload.components).toHaveLength(2);
    expect((payload.flags as number) & MessageFlags.IsComponentsV2).toBeTruthy();
  });

  it("ORs the ephemeral flag into the page flags", () => {
    const page: PagePayload = { content: "x", flags: MessageFlags.IsComponentsV2 };
    const payload = toPayload(page, null, MessageFlags.Ephemeral);
    const flags = payload.flags as number;
    expect(flags & MessageFlags.IsComponentsV2).toBeTruthy();
    expect(flags & MessageFlags.Ephemeral).toBeTruthy();
  });

  it("omits an empty nav (single page) and adds no flags", () => {
    const embed = new EmbedBuilder().setTitle("solo");
    const payload = toPayload(embed, null, 0);
    expect(payload.components).toEqual([]);
    expect(payload.flags).toBeUndefined();
  });

  it("preserves content and files on a payload page", () => {
    const page: PagePayload = { content: "hello", files: [] };
    const payload = toPayload(page, nav(), 0);
    expect(payload.content).toBe("hello");
    expect(payload.components).toHaveLength(1);
  });
});

describe("toPayload", () => {
  it("reads flags given by name", () => {
    const payload = toPayload({ components: [], flags: ["IsComponentsV2"] }, nav(), MessageFlags.Ephemeral);
    expect(payload.flags).toBe(MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral);
  });
});

/** A context whose sent message answers with what the test decides. */
function interactive(message: Record<string, unknown>) {
  const i = fakeInteraction({ kind: "button", customId: "x" });
  const { followUp } = i;
  i.followUp = async (payload) => ({ ...(await followUp(payload)), ...message });
  i.fetchReply = (async () => ({ id: "source" })) as never;
  const logger = { error: vi.fn() };
  const ctx = { interaction: i, reply: createResponder(i as never).reply, user: { id: "user-1" }, logger };
  return { i, logger, ctx: ctx as never };
}

describe("confirm", () => {
  const clicked = (suffix: string, update: () => Promise<unknown>) => ({
    awaitMessageComponent: async () => ({ customId: `n:${suffix}`, update }),
  });

  it("listens on its own message after an update deferral, not on the source message", async () => {
    const { i, ctx } = interactive(clicked("y", async () => undefined));
    await i.deferUpdate();
    expect(await confirm(ctx, { content: "Sure?" })).toBe(true);
    expect(methods(i)).toEqual(["deferUpdate", "followUp"]);
  });

  it("keeps the answer when greying the buttons out fails", async () => {
    const { i, ctx } = interactive(clicked("y", async () => Promise.reject(new Error("Unknown interaction"))));
    await i.deferUpdate();
    expect(await confirm(ctx, { content: "Sure?" })).toBe(true);
  });

  it("is a no when nobody answers", async () => {
    const { i, ctx } = interactive({ awaitMessageComponent: async () => Promise.reject(new Error("time")) });
    await i.deferUpdate();
    expect(await confirm(ctx, { content: "Sure?" })).toBe(false);
  });
});

describe("paginate", () => {
  it("logs a page that cannot be built instead of leaving a rejection unhandled", async () => {
    const listeners: Record<string, (i: unknown) => Promise<void>> = {};
    const { i, ctx, logger } = interactive({
      createMessageComponentCollector: ({ filter }: { filter: unknown }) => ({
        filter,
        on: (event: string, listener: (i: unknown) => Promise<void>) => (listeners[event] = listener),
      }),
    });
    await i.deferUpdate();
    await paginate(ctx, {
      count: 2,
      pages: (index) => {
        if (index === 1) throw new Error("database down");
        return new EmbedBuilder().setTitle("one");
      },
    });
    const nav = (i.calls[1]!.payload as { components: Array<{ components: Array<{ data: { custom_id: string } }> }> }).components[0]!;
    const next = nav.components.map((b) => b.data.custom_id).find((id) => id.endsWith(":next"))!;
    await expect(listeners.collect!({ customId: next, update: vi.fn() })).resolves.toBeUndefined();
    expect(logger.error).toHaveBeenCalledOnce();
    await expect(listeners.end!(undefined)).resolves.toBeUndefined();
  });
});
