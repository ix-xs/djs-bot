---
title: "Overflow menus"
description: "An overflow menu is the ... button that opens a list of actions. Each action is defined once with a routing id and typed params, like a button, and the menu is built where you send the message."
---

| | |
| --- | --- |
| Message format | Components V2 only: the message needs `MessageFlags.IsComponentsV2` |
| Where it goes | In a `ui.row`, next to buttons, or as the accessory of a `ui.section` |
| An action | `defineMenuItem`, routed by its `id`, or `ui.linkItem` for a URL |
| File suffix | `.menuitem.ts` |

## Define the actions

```ts title="features/tickets/actions.menuitem.ts"
import { defineMenuItem, p } from "@ix-xs/djs-bot";
import { ConfirmDelete } from "./delete.modal.js";

export const ArchiveItem = defineMenuItem({
  id: "ticket:archive",
  label: "Archive",
  description: "Close it and keep the messages",
  emoji: "📦",
  params: { ticketId: p.string },
  run: (ctx) => ctx.reply.success(`Ticket ${ctx.params.ticketId} archived.`, { ephemeral: true }),
});

export const DeleteItem = defineMenuItem({
  id: "ticket:delete",
  label: "Delete",
  danger: true,
  params: { ticketId: p.string },
  run: (ctx) => ctx.showModal(ConfirmDelete, { ticketId: ctx.params.ticketId }),
});
```

`params`, `guards` and `defer` work as on a [button](/components/buttons/).
`ctx` has `ctx.update` and `ctx.showModal` too. Menu items and buttons are
routed separately, so an item may have the `id` of a button.

## Build the menu

```ts title="features/tickets/panel.command.ts"
import { defineCommand, ui, MessageFlags } from "@ix-xs/djs-bot";
import { ArchiveItem, DeleteItem } from "./actions.menuitem.js";
import { CloseTicket } from "./close.button.js";

export default defineCommand({
  name: "panel",
  description: "Show a ticket",
  run: async (ctx) => {
    const ticketId = "42";
    await ctx.reply({
      flags: MessageFlags.IsComponentsV2,
      components: [
        ui.text(`## Ticket #${ticketId}`),
        ui.row(
          CloseTicket.build({ ticketId, ownerId: ctx.user.id }),
          ui.menu(
            { label: "Ticket", items: [ArchiveItem.build({ ticketId }), ui.linkItem("Rules", "https://example.com/rules")] },
            { label: "Danger zone", items: [DeleteItem.build({ ticketId })] },
          ),
        ),
      ],
    });
  },
});
```

| Call | What it builds |
| --- | --- |
| `ui.menu(item, item)` | One list, without a title |
| `ui.menu({ label, items }, ...)` | Groups, each with an optional title |
| `Item.build(params, { label, description, emoji, danger, disabled })` | An action, with its look changed for this message |
| `ui.linkItem(label, url, { description, emoji })` | An action that opens a URL, without a handler |

## Reference

Every option, property and type, with what it accepts and returns, is in the API reference:

- `defineMenuItem()`: Defines an action of an overflow menu.
- `MenuItemInput`: Input accepted by `defineMenuItem`.
- `MenuItemDefinition`: A registered action with typed customId params.
- `MenuItemVisualOptions`: What `build()` may change for one message.
- `MenuItemContext`: Context passed to the handler.
- `ui`: Terse component factories.
- `MenuGroupOptions`: A group of actions in a `ui.menu`.

## Limits and errors

| Limit | Value |
| --- | --- |
| Actions in a menu, all groups together | 8 |
| Groups in a menu | 8 |
| Label, group title | 80 characters |
| Description | 100 characters |
| customId, key and params together | 100 characters |
| URL of a link | 512 characters |

The codes are those of every component:
[`DJSBOT_E013`](/api/errors/#djsbot_e013) for an invalid `id`,
[`DJSBOT_E011`](/api/errors/#djsbot_e011) for two items with the same one, and
[`DJSBOT_E020`](/api/errors/#djsbot_e020) for a customId that is too long.

## See also

- [Buttons](/components/buttons/) for `p` and how params travel in the customId
- [Components V2](/components/components-v2/) for the rest of the message
- [Testing](/production/testing/) for `harness.menuItem`
