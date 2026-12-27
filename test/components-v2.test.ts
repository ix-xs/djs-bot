import { describe, it, expect } from "vitest";
import {
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  MenuActionItemStyle,
  MessageFlags,
  ThumbnailSize,
  createComponentBuilder,
} from "discord.js";
import { createResponder, describeInteraction } from "../src/context.js";
import { defineBot, defineButton, defineFeature, defineMenuItem, fail, guard, isBotError, p, ui } from "../src/index.js";
import { createHarness } from "../src/testing.js";
import { fakeInteraction, methods } from "./fakes.js";

const Archive = defineMenuItem({
  id: "ticket:archive",
  label: "Archive",
  description: "Close it and keep it",
  emoji: "📦",
  params: { ticketId: p.string },
  run: (ctx) => ctx.reply.success(`archived ${ctx.params.ticketId}`),
});
const Delete = defineMenuItem({ id: "ticket:delete", label: "Delete", danger: true, run: (ctx) => ctx.update("gone") });

describe("defineMenuItem", () => {
  it("builds an item that carries its params", () => {
    const json = Archive.build({ ticketId: "42" }).toJSON() as unknown as Record<string, unknown>;
    expect(json).toMatchObject({
      type: ComponentType.MenuActionItem,
      style: MenuActionItemStyle.Default,
      label: "Archive",
      description: "Close it and keep it",
      emoji: { name: "📦" },
    });
    expect(String(json.custom_id)).toMatch(/^ticket:archive\$/);
  });

  it("lets build() override the look, and reads custom emojis", () => {
    const json = Delete.build(undefined, {
      label: "Supprimer",
      description: "Définitif",
      emoji: "<a:bin:123456789012345678>",
      danger: false,
      disabled: true,
    }).toJSON();
    expect(json).toMatchObject({
      label: "Supprimer",
      description: "Définitif",
      emoji: { id: "123456789012345678", name: "bin", animated: true },
      style: MenuActionItemStyle.Default,
      disabled: true,
    });
    expect(Delete.build().toJSON()).toMatchObject({ style: MenuActionItemStyle.Danger });
  });

  it("refuses an id that cannot be routed", () => {
    let error: unknown;
    try {
      defineMenuItem({ id: "a$b", label: "x", run: () => undefined });
    } catch (caught) {
      error = caught;
    }
    expect(isBotError(error) && error.code).toBe("DJSBOT_E013");
  });

  const route = async (features: Parameters<typeof defineBot>[0]["features"], customId: string) => {
    const bot = defineBot({ logger: { level: "silent" }, features });
    await bot.load();
    (bot as unknown as { _client: unknown })._client = { ws: { ping: 1 } };
    const i = fakeInteraction({ kind: "menuItem", customId });
    await (bot as unknown as { handleInteraction(i: unknown): Promise<void> }).handleInteraction(i);
    return { bot, i };
  };
  const idOf = (item: { toJSON(): unknown }) => (item.toJSON() as { custom_id: string }).custom_id;

  it("is routed, with its params, from a feature", async () => {
    const { bot, i } = await route([defineFeature({ name: "tickets", menuItems: [Archive] })], idOf(Archive.build({ ticketId: "42" })));
    expect(methods(i)).toEqual(["reply"]);
    expect(JSON.stringify(i.calls[0]!.payload)).toContain("archived 42");
    expect(bot.stats()).toMatchObject({ components: 1, errors: 0 });
    expect((await bot.describe()).menuItems).toEqual(["ticket:archive"]);
  });

  it("has ctx.update, and is left alone when no definition matches", async () => {
    expect(methods((await route([Delete], "ticket:delete")).i)).toEqual(["update"]);
    expect(methods((await route([Delete], "someone:else")).i)).toEqual([]);
  });

  it("may share its id with a button: Discord tells them apart", async () => {
    const Same = defineButton({ id: "ticket:delete", run: () => undefined });
    expect(methods((await route([Delete, Same], "ticket:delete")).i)).toEqual(["update"]);
  });

  it("is named by describeInteraction, and runs in the harness", async () => {
    const i = fakeInteraction({ kind: "menuItem", customId: idOf(Archive.build({ ticketId: "1" })) });
    expect(describeInteraction(i as never)).toEqual({ kind: "menuItem", name: "ticket:archive" });

    const h = createHarness();
    expect((await h.menuItem(Archive, { params: { ticketId: "7" } })).replies).toEqual([{ type: "success", content: "archived 7" }]);
    const Closed = defineMenuItem({ id: "x", label: "x", guards: [guard("no", () => fail("nope"))], run: () => undefined });
    expect(await h.menuItem(Closed)).toMatchObject({ passedGuards: false, rejectionReason: "nope" });
  });
});

describe("ui: overflow menus, collapsibles and thumbnails", () => {
  it("puts loose items in one group, and keeps labelled groups apart", () => {
    const menu = ui.menu(
      Archive.build({ ticketId: "1" }),
      ui.linkItem("Docs", "https://example.com", { emoji: "📖", description: "Read" }),
      { label: "Danger zone", items: [Delete.build()] },
      ui.linkItem("Site", "https://example.com"),
    );
    const { groups } = menu.toJSON();
    expect(groups.map((group) => [group.label, group.components.length])).toEqual([
      [undefined, 2],
      ["Danger zone", 1],
      [undefined, 1],
    ]);
    expect(groups[0]!.components[1]).toMatchObject({
      style: MenuActionItemStyle.Link,
      url: "https://example.com",
      emoji: { name: "📖" },
      description: "Read",
    });
  });

  it("goes in a row or beside a section", () => {
    const menu = () => ui.menu(Delete.build());
    expect(ui.row(menu()).toJSON().components[0]).toMatchObject({ type: ComponentType.OverflowMenu });
    expect(ui.section({ text: "Ticket", accessory: menu() }).toJSON().accessory).toMatchObject({ type: ComponentType.OverflowMenu });
  });

  it("builds collapsibles from text and components, alone or in a container", () => {
    const collapsible = ui.collapsible(
      { label: "Rules", description: "Read me", content: "1. Be kind", expanded: true },
      { label: "More", content: ["Text", ui.separator(), ui.row(ui.linkButton("Docs", "https://example.com"))] },
      { label: "One", content: ui.text("alone") },
    );
    const json = ui.container({ accent: 0x5865f2 }, collapsible).toJSON().components[0] as never as {
      type: number;
      items: Array<Record<string, unknown> & { components: Array<{ type: number }> }>;
    };
    expect(json.type).toBe(ComponentType.Collapsible);
    expect(json.items[0]).toMatchObject({ label: "Rules", description: "Read me", expanded: true });
    expect(json.items.map((item) => item.components.map((c) => c.type))).toEqual([
      [ComponentType.TextDisplay],
      [ComponentType.TextDisplay, ComponentType.Separator, ComponentType.ActionRow],
      [ComponentType.TextDisplay],
    ]);
  });

  it("still takes the alt text of a thumbnail as a string, or its options", () => {
    expect(ui.thumbnail("https://example.com/a.png", "Alt").toJSON()).toMatchObject({ description: "Alt" });
    expect(
      ui.thumbnail("https://example.com/a.png", { size: "small", spoiler: true, description: "Alt" }).toJSON(),
    ).toMatchObject({ size: ThumbnailSize.Small, spoiler: true, description: "Alt" });
    // 0 is a size, not "none".
    expect(ui.thumbnail("https://example.com/a.png", { size: "largeResponsive" }).toJSON().size).toBe(0);
  });
});

describe("ctx.update.disable on a Components V2 message", () => {
  const button = () => new ButtonBuilder().setCustomId("a").setLabel("A").setStyle(ButtonStyle.Primary);

  it("disables what is clickable at any depth, and keeps the rest", async () => {
    const card = ui.container(
      ui.text("Hello"),
      ui.section({ text: "Ticket", accessory: ui.menu({ label: "G", items: [Delete.build()] }) }),
      ui.collapsible({ label: "More", content: [ui.row(button())] }),
      ui.row(button()),
    );
    const i = fakeInteraction({ kind: "button", customId: "a" });
    i.message = { components: [card], flags: { bitfield: MessageFlags.IsComponentsV2 } };
    await createResponder(i as never).update!.disable();

    const payload = i.calls[0]!.payload as { flags?: number; components: never[] };
    expect(payload.flags).toBe(MessageFlags.IsComponentsV2);
    const text = JSON.stringify(payload.components);
    // The menu item, the button in the collapsible and the one in the row.
    expect(text.match(/"disabled":true/g)).toHaveLength(3);
    expect(text).toContain("Hello");
    // What is sent is still a valid container.
    expect(() => createComponentBuilder(payload.components[0]!).toJSON()).not.toThrow();
    // The message object of discord.js is not modified.
    expect(JSON.stringify(card.toJSON())).not.toContain('"disabled":true');
  });

  it("refers to a file by its attachment name, the only form Discord accepts", async () => {
    const i = fakeInteraction({ kind: "button", customId: "a" });
    const file = { type: ComponentType.File, name: "log.txt", file: { url: "https://cdn.discordapp.com/x/log.txt?ex=1" } };
    i.message = { components: [{ toJSON: () => file }], flags: { bitfield: MessageFlags.IsComponentsV2 } };
    await createResponder(i as never).update!.disable();
    expect((i.calls[0]!.payload as { components: unknown[] }).components[0]).toMatchObject({ file: { url: "attachment://log.txt" } });
  });

  it("sends no flag for a classic message", async () => {
    const i = fakeInteraction({ kind: "button", customId: "a" });
    i.message = { components: [ui.row(button())], flags: { bitfield: 0 } };
    await createResponder(i as never).update!.disable();
    const payload = i.calls[0]!.payload as { flags?: number; components: Array<{ components: unknown[] }> };
    expect(payload).not.toHaveProperty("flags");
    expect(payload.components[0]!.components[0]).toMatchObject({ disabled: true, custom_id: "a" });
  });
});
