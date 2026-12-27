/**
 * `ui` - terse factories for discord.js message components, including the
 * Components V2 display components (containers, collapsibles, sections, text,
 * separators, galleries, thumbnails, files) and the overflow menu. These are thin wrappers: every function returns
 * a real discord.js builder, so you keep full access to its methods.
 *
 * Components V2 requires the `MessageFlags.IsComponentsV2` flag on the message,
 * and such a message may not also use `content` or `embeds`.
 *
 * @module ui
 */
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  CollapsibleBuilder,
  CollapsibleItemBuilder,
  ContainerBuilder,
  FileBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MenuActionItemBuilder,
  MenuActionItemStyle,
  OverflowMenuBuilder,
  OverflowMenuGroupBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
  ThumbnailSize,
  parseEmoji,
  type APIMessageComponentEmoji,
  type MessageActionRowComponentBuilder,
  type PollData,
} from "discord.js";

/**
 * What can be shown inside an item of a {@link ui.collapsible}: a text block,
 * separator, section, media gallery, file, or an action row.
 */
export type CollapsibleChild =
  | TextDisplayBuilder
  | SeparatorBuilder
  | SectionBuilder
  | MediaGalleryBuilder
  | FileBuilder
  | ActionRowBuilder<MessageActionRowComponentBuilder>;

/** What can live inside a {@link ui.container}: the same components, and collapsibles. */
export type ContainerChild = CollapsibleChild | CollapsibleBuilder;

/** One item of a {@link ui.collapsible}: a header that opens and closes its content. */
export interface CollapsibleItemOptions {
  /** The header, always visible (up to 100 characters). */
  label: string;
  /** A second line under the header (up to 100 characters). */
  description?: string;
  /** Whether the item is open when the message is shown. Default `false`. */
  expanded?: boolean;
  /** What the item reveals. A string is a block of markdown, as in {@link ui.text}. */
  content: string | CollapsibleChild | ReadonlyArray<string | CollapsibleChild>;
}

/** A labelled group of items in a {@link ui.menu}. */
export interface MenuGroupOptions {
  /** The title above the items (up to 80 characters). */
  label?: string;
  /** The items: `Item.build(...)` of a `defineMenuItem`, or `ui.linkItem(...)`. */
  items: readonly MenuActionItemBuilder[];
}

/** Options for {@link ui.thumbnail}. */
export interface ThumbnailOptions {
  /** The alt text (up to 1024 characters). */
  description?: string;
  /**
   * How big the image is. The `Responsive` sizes shrink with the width of the
   * message. Default `"largeResponsive"`.
   */
  size?: "largeResponsive" | "large" | "mediumResponsive" | "medium" | "small";
  /** Hide the image behind a spoiler. */
  spoiler?: boolean;
}

const THUMBNAIL_SIZES = {
  largeResponsive: ThumbnailSize.LargeResponsive,
  large: ThumbnailSize.Large,
  mediumResponsive: ThumbnailSize.MediumResponsive,
  medium: ThumbnailSize.Medium,
  small: ThumbnailSize.Small,
} as const;

/** The emoji of a menu item: its builder, unlike the button's, does not read `"🥗"` or `"<:name:id>"`. */
export function parseItemEmoji(text: string): APIMessageComponentEmoji {
  const { id, name, animated } = parseEmoji(text) ?? { name: text };
  return id ? { id, name, animated } : { name };
}

/** Appearance options for a {@link ui.container}. */
export interface ContainerOptions {
  /** Colour of the bar on the left edge, e.g. `0x5865f2` or `Colors.Blurple`. */
  accent?: number;
  /** Hide the whole container behind a spoiler. */
  spoiler?: boolean;
}

/** Options for {@link ui.poll}. */
export interface PollOptions {
  /** How long the poll stays open, in hours (1 to 768). Default `24`. */
  hours?: number;
  /** Let people pick several answers. Default `false`. */
  multiple?: boolean;
}

function isContainerOptions(value: unknown): value is ContainerOptions {
  // A builder is a class instance; the options bag is a plain object literal.
  return typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;
}

function row<T extends MessageActionRowComponentBuilder>(...components: T[]): ActionRowBuilder<T>;
// Components of different types: TypeScript would take the first one's type for all.
function row<T extends MessageActionRowComponentBuilder[]>(...components: T): ActionRowBuilder<T[number]>;
function row(...components: MessageActionRowComponentBuilder[]): ActionRowBuilder<MessageActionRowComponentBuilder> {
  return new ActionRowBuilder<MessageActionRowComponentBuilder>().addComponents(...components);
}

/** Terse component factories. All return real discord.js builders. */
export const ui = {
  /**
   * An action row holding buttons or a select menu.
   * @example ui.row(Close.build({ id }), ui.linkButton("Docs", "https://..."))
   * @example ui.row(Reply.build({ id }), ui.menu(Archive.build({ id }), Delete.build({ id })))
   */
  row,

  /** A link button (no handler - opens a URL). */
  linkButton(label: string, url: string, emoji?: string): ButtonBuilder {
    const b = new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel(label).setURL(url);
    if (emoji) b.setEmoji(emoji);
    return b;
  },

  /**
   * An overflow menu: the "..." button that opens a list of actions, up to 8
   * in total. It goes in a {@link ui.row}, next to buttons, or on the right of
   * a {@link ui.section}. Pass the items, or groups of items to put a title
   * above some of them. The message needs the `IsComponentsV2` flag.
   * @example ui.menu(Rename.build({ id }), Archive.build({ id }))
   * @example
   * ui.menu(
   *   { label: "Ticket", items: [Rename.build({ id }), Archive.build({ id })] },
   *   { label: "Danger zone", items: [Delete.build({ id })] },
   * )
   */
  menu(...entries: ReadonlyArray<MenuActionItemBuilder | MenuGroupOptions>): OverflowMenuBuilder {
    const menu = new OverflowMenuBuilder();
    // Items given on their own, one after the other, share a group without a title.
    let loose: OverflowMenuGroupBuilder | undefined;
    for (const entry of entries) {
      if (entry instanceof MenuActionItemBuilder) {
        if (!loose) menu.addGroups((loose = new OverflowMenuGroupBuilder()));
        loose.addComponents(entry);
        continue;
      }
      loose = undefined;
      const group = new OverflowMenuGroupBuilder().addComponents(...entry.items);
      if (entry.label) group.setLabel(entry.label);
      menu.addGroups(group);
    }
    return menu;
  },

  /** A menu item that opens a URL (no handler), for {@link ui.menu}. */
  linkItem(
    label: string,
    url: string,
    options: {
      /** The line under the label (up to 100 characters). */
      description?: string;
      /** An emoji shown before the label. */
      emoji?: string;
    } = {},
  ): MenuActionItemBuilder {
    const item = new MenuActionItemBuilder().setStyle(MenuActionItemStyle.Link).setLabel(label).setURL(url);
    if (options.description) item.setDescription(options.description);
    if (options.emoji) item.setEmoji(parseItemEmoji(options.emoji));
    return item;
  },

  /**
   * A premium button: opens the purchase flow of one of your app's SKUs.
   * Discord supplies the label, and no handler runs on your side.
   */
  premiumButton(skuId: string): ButtonBuilder {
    return new ButtonBuilder().setStyle(ButtonStyle.Premium).setSKUId(skuId);
  },

  /**
   * A native poll, to pass as the `poll` of a message.
   * @example
   * await ctx.reply({ poll: ui.poll("Pizza tonight?", ["Yes", { text: "No", emoji: "🥗" }], { hours: 12 }) });
   */
  poll(
    question: string,
    answers: ReadonlyArray<string | { text: string; emoji?: string }>,
    options: PollOptions = {},
  ): PollData {
    return {
      question: { text: question },
      answers: answers.map((answer) => (typeof answer === "string" ? { text: answer } : answer)),
      duration: options.hours ?? 24,
      allowMultiselect: options.multiple ?? false,
    };
  },

  /* ----------------------------- Components V2 ---------------------------- */

  /**
   * A V2 container that groups display components. Pass an options object first
   * to give it an accent colour or hide it behind a spoiler.
   * @example ui.container({ accent: Colors.Blurple }, ui.text("## Title"), ui.separator())
   */
  container(...args: [ContainerOptions, ...ContainerChild[]] | ContainerChild[]): ContainerBuilder {
    const [first, ...rest] = args;
    const options = isContainerOptions(first) ? first : {};
    const components = (isContainerOptions(first) ? rest : args) as ContainerChild[];

    const c = new ContainerBuilder();
    if (options.accent !== undefined) c.setAccentColor(options.accent);
    if (options.spoiler) c.setSpoiler(true);
    for (const component of components) addToContainer(c, component);
    return c;
  },

  /**
   * One to ten items the user opens and closes on their side: no interaction
   * reaches the bot. It goes at the top level of the message or in a
   * {@link ui.container}, not in another collapsible.
   * @example
   * ui.collapsible(
   *   { label: "Rules", content: "1. Be kind\n2. No spam", expanded: true },
   *   { label: "Roles", content: ["Pick yours:", ui.row(RoleMenu.build())] },
   * )
   */
  collapsible(...items: CollapsibleItemOptions[]): CollapsibleBuilder {
    return new CollapsibleBuilder().addItems(
      ...items.map(({ label, description, expanded, content }) => {
        const item = new CollapsibleItemBuilder().setLabel(label);
        if (description) item.setDescription(description);
        if (expanded) item.setExpanded(true);
        for (const child of Array.isArray(content) ? (content as ReadonlyArray<string | CollapsibleChild>) : [content]) {
          addChild(item, typeof child === "string" ? ui.text(child) : (child as CollapsibleChild));
        }
        return item;
      }),
    );
  },

  /** A markdown text block (Components V2). */
  text(content: string): TextDisplayBuilder {
    return new TextDisplayBuilder().setContent(content);
  },

  /** A horizontal separator, optionally with a divider line and spacing. */
  separator(
    options: {
      /** Whether a visible line is drawn. Default `true`. */
      divider?: boolean;
      /** How much empty space the separator takes. Default `"small"`. */
      spacing?: "small" | "large";
    } = {},
  ): SeparatorBuilder {
    const s = new SeparatorBuilder();
    if (options.divider !== undefined) s.setDivider(options.divider);
    s.setSpacing(options.spacing === "large" ? SeparatorSpacingSize.Large : SeparatorSpacingSize.Small);
    return s;
  },

  /**
   * A section: text on the left, and a thumbnail, a button or an overflow menu on the right.
   * @example ui.section({ text: "Profile", accessory: ui.thumbnail(url) })
   */
  section(options: {
    /** The text on the left: one block of markdown, or up to three. */
    text: string | string[];
    /** What sits on the right: `ui.thumbnail(url)`, a button or `ui.menu(...)`. */
    accessory: ThumbnailBuilder | ButtonBuilder | OverflowMenuBuilder;
  }): SectionBuilder {
    const s = new SectionBuilder();
    const lines = Array.isArray(options.text) ? options.text : [options.text];
    s.addTextDisplayComponents(...lines.map((l) => new TextDisplayBuilder().setContent(l)));
    if (options.accessory instanceof ButtonBuilder) s.setButtonAccessory(options.accessory);
    else if (options.accessory instanceof OverflowMenuBuilder) s.setOverflowMenuAccessory(options.accessory);
    else s.setThumbnailAccessory(options.accessory);
    return s;
  },

  /**
   * A thumbnail accessory for a {@link ui.section}. The second argument is its
   * alt text, or its options.
   * @example ui.thumbnail(url, { size: "small", description: "Avatar" })
   */
  thumbnail(url: string, options: string | ThumbnailOptions = {}): ThumbnailBuilder {
    const { description, size, spoiler } = typeof options === "string" ? { description: options } : options;
    const t = new ThumbnailBuilder().setURL(url);
    if (description) t.setDescription(description);
    if (size) t.setSize(THUMBNAIL_SIZES[size]);
    if (spoiler) t.setSpoiler(true);
    return t;
  },

  /** A media gallery of images/videos, by URL (supports `attachment://name`). */
  gallery(...urls: string[]): MediaGalleryBuilder {
    return new MediaGalleryBuilder().addItems(
      ...urls.map((url) => new MediaGalleryItemBuilder().setURL(url)),
    );
  },

  /** A file display component (references an `attachment://name`). */
  file(attachmentUrl: string): FileBuilder {
    return new FileBuilder().setURL(attachmentUrl);
  },
};

function addToContainer(container: ContainerBuilder, component: ContainerChild): void {
  if (component instanceof CollapsibleBuilder) container.addCollapsibleComponents(component);
  else addChild(container, component);
}

function addChild(container: ContainerBuilder | CollapsibleItemBuilder, component: CollapsibleChild): void {
  if (component instanceof TextDisplayBuilder) container.addTextDisplayComponents(component);
  else if (component instanceof SeparatorBuilder) container.addSeparatorComponents(component);
  else if (component instanceof SectionBuilder) container.addSectionComponents(component);
  else if (component instanceof MediaGalleryBuilder) container.addMediaGalleryComponents(component);
  else if (component instanceof FileBuilder) container.addFileComponents(component);
  else if (component instanceof ActionRowBuilder)
    container.addActionRowComponents(component as ActionRowBuilder<MessageActionRowComponentBuilder>);
}
