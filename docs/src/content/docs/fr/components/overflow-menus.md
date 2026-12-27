---
title: "Menus d'actions"
description: "Un menu d'actions est le bouton ... qui ouvre une liste d'actions. Chaque action est définie une fois avec un identifiant de routage et des paramètres typés, comme un bouton, et le menu est construit là où vous envoyez le message."
---

| | |
| --- | --- |
| Format de message | Components V2 uniquement : le message a besoin de `MessageFlags.IsComponentsV2` |
| Où il se place | Dans un `ui.row`, à côté de boutons, ou en accessoire d'une `ui.section` |
| Une action | `defineMenuItem`, routée par son `id`, ou `ui.linkItem` pour une URL |
| Suffixe de fichier | `.menuitem.ts` |

## Définir les actions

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

`params`, `guards` et `defer` fonctionnent comme sur un [bouton](/components/buttons/).
`ctx` possède aussi `ctx.update` et `ctx.showModal`. Les actions et les boutons
sont routés séparément : une action peut donc porter l'`id` d'un bouton.

## Construire le menu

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

| Appel | Ce qu'il construit |
| --- | --- |
| `ui.menu(item, item)` | Une seule liste, sans titre |
| `ui.menu({ label, items }, ...)` | Des groupes, chacun avec un titre facultatif |
| `Item.build(params, { label, description, emoji, danger, disabled })` | Une action, dont l'apparence change pour ce message |
| `ui.linkItem(label, url, { description, emoji })` | Une action qui ouvre une URL, sans gestionnaire |

## Référence

Chaque option, propriété et type, avec ce qu'il accepte et renvoie, est dans la référence de l'API :

- `defineMenuItem()` : Définit une action d'un menu d'actions.
- `MenuItemInput` : Entrée acceptée par `defineMenuItem`.
- `MenuItemDefinition` : Une action enregistrée, avec des paramètres de customId typés.
- `MenuItemVisualOptions` : Ce que `build()` peut changer pour un message.
- `MenuItemContext` : Contexte transmis au gestionnaire.
- `ui` : Fabriques de composants concises.
- `MenuGroupOptions` : Un groupe d'actions dans un `ui.menu`.

## Limites et erreurs

| Limite | Valeur |
| --- | --- |
| Actions dans un menu, tous groupes confondus | 8 |
| Groupes dans un menu | 8 |
| Libellé, titre d'un groupe | 80 caractères |
| Description | 100 caractères |
| customId, clé et paramètres ensemble | 100 caractères |
| URL d'un lien | 512 caractères |

Les codes sont ceux de tous les composants :
[`DJSBOT_E013`](/api/errors/#djsbot_e013) pour un `id` invalide,
[`DJSBOT_E011`](/api/errors/#djsbot_e011) pour deux actions qui portent le même, et
[`DJSBOT_E020`](/api/errors/#djsbot_e020) pour un customId trop long.

## Voir aussi

- [Boutons](/components/buttons/) pour `p` et la façon dont les paramètres voyagent dans le customId
- [Components V2](/components/components-v2/) pour le reste du message
- [Tests](/production/testing/) pour `harness.menuItem`
