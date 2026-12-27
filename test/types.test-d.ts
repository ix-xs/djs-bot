/**
 * Type-level tests. These have no runtime assertions - they fail the build
 * (via `npm run test:types`) if the framework's type contracts regress.
 * Notably, they lock the `required` → non-optional inference that a subtle
 * generics bug once broke.
 */
import {
  s,
  p,
  field,
  defineCommand,
  defineButton,
  defineMenuItem,
  ui,
  defineModal,
  defineService,
  defineStringSelect,
  defineSelectMenu,
  type StringSelectDefinition,
  type SelectMenuDefinition,
  type KVStore,
  type InferOptions,
  type InferParams,
  type InferFields,
} from "../src/index.js";
import { ButtonBuilder, type ActionRowBuilder, type BaseMessageOptions, type OverflowMenuBuilder } from "discord.js";
import type { Attachment, Collection, GuildBasedChannel, GuildMember, Role, User } from "discord.js";

/* ------------------------------- helpers --------------------------------- */

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

/* ------------------------- option required inference --------------------- */

const options = {
  target: s.user({ required: true }),
  reason: s.string(),
  days: s.integer({ min: 0, max: 7 }),
  flag: s.boolean({ required: true }),
  where: s.channel({ required: true }),
  who: s.role(),
  any: s.mentionable({ required: true }),
  file: s.attachment(),
  member: s.member({ required: true }),
};
type Opts = InferOptions<typeof options>;

// Required options are non-optional and correctly typed…
type _r1 = Expect<Equal<Opts["target"], User>>;
type _r2 = Expect<Equal<Opts["flag"], boolean>>;
type _r3 = Expect<Equal<Opts["where"], GuildBasedChannel>>;
type _r4 = Expect<Equal<Opts["any"], Role | User | GuildMember>>;
type _r5 = Expect<Equal<Opts["member"], GuildMember>>;

// …optional options include `| undefined`.
type _o1 = Expect<Equal<Opts["reason"], string | undefined>>;
type _o2 = Expect<Equal<Opts["days"], number | undefined>>;
type _o3 = Expect<Equal<Opts["who"], Role | undefined>>;
type _o4 = Expect<Equal<Opts["file"], Attachment | undefined>>;

/* --------------------------- customId params ----------------------------- */

type Params = InferParams<{ id: typeof p.string; page: typeof p.number; open: typeof p.boolean }>;
type _p1 = Expect<Equal<Params, { id: string; page: number; open: boolean }>>;

/* ----------------------------- modal fields ------------------------------ */

type Fields = InferFields<{ subject: ReturnType<typeof field.short>; body: ReturnType<typeof field.paragraph> }>;
type _f1 = Expect<Equal<Fields, { subject: string; body: string }>>;

/* --------------------- ctx types inside handlers ------------------------- */

defineCommand({
  name: "t",
  description: "t",
  options: { user: s.user({ required: true }), note: s.string() },
  run: (ctx) => {
    type _c1 = Expect<Equal<typeof ctx.options.user, User>>;
    type _c2 = Expect<Equal<typeof ctx.options.note, string | undefined>>;
    type _c3 = Expect<Equal<typeof ctx.locale, string>>;
    void ctx.t("k");
  },
});

defineButton({
  id: "b",
  params: { ticketId: p.string, page: p.number },
  run: (ctx) => {
    type _b1 = Expect<Equal<typeof ctx.params.ticketId, string>>;
    type _b2 = Expect<Equal<typeof ctx.params.page, number>>;
  },
});

defineModal({
  id: "m",
  title: "m",
  fields: { note: field.paragraph({ label: "Note" }) },
  run: (ctx) => {
    type _m1 = Expect<Equal<typeof ctx.fields.note, string>>;
  },
});

// Reference the type aliases so unused-locals rules don't complain.
export type _Check = [
  _r1, _r2, _r3, _r4, _r5, _o1, _o2, _o3, _o4, _p1, _f1,
];

/* ------------------------- modal fields, every kind ----------------------- */

const richFields = {
  note: field.text("Display only"),
  title: field.short({ label: "Title", required: true }),
  tags: field.select({ label: "Tags", options: [{ label: "A", value: "a" }] }),
  who: field.users({ label: "Who" }),
  roles: field.roles({ label: "Roles" }),
  where: field.channels({ label: "Where" }),
  proof: field.files({ label: "Proof" }),
  plan: field.radio({ label: "Plan", required: true, options: [{ label: "A", value: "a" }, { label: "B", value: "b" }] }),
  maybe: field.radio({ label: "Maybe", options: [{ label: "A", value: "a" }, { label: "B", value: "b" }] }),
  extras: field.checkboxes({ label: "Extras", options: [{ label: "A", value: "a" }] }),
  agree: field.checkbox({ label: "Agree" }),
};
type Rich = InferFields<typeof richFields>;
type _rich1 = Expect<Equal<Rich["title"], string>>;
type _rich2 = Expect<Equal<Rich["tags"], string[]>>;
type _rich3 = Expect<Equal<Rich["who"], Collection<string, User>>>;
type _rich4 = Expect<Equal<Rich["roles"], Collection<string, Role>>>;
type _rich5 = Expect<Equal<Rich["where"], Collection<string, GuildBasedChannel>>>;
type _rich6 = Expect<Equal<Rich["proof"], Collection<string, Attachment>>>;
type _rich7 = Expect<Equal<Rich["plan"], string>>; // required radio: never undefined
type _rich8 = Expect<Equal<Rich["maybe"], string | undefined>>;
type _rich9 = Expect<Equal<Rich["extras"], string[]>>;
type _rich10 = Expect<Equal<Rich["agree"], boolean>>;
// A text block is display only: it must not appear in ctx.fields.
type _rich11 = Expect<Equal<"note" extends keyof Rich ? true : false, false>>;

const RichModal = defineModal({
  id: "rich",
  title: "Rich",
  params: { ticket: p.string },
  fields: richFields,
  run: (ctx) => {
    type _m1 = Expect<Equal<typeof ctx.fields.agree, boolean>>;
    type _m2 = Expect<Equal<typeof ctx.params.ticket, string>>;
  },
});

/* ------------------- ctx.showModal checks the modal's params -------------- */

defineCommand({
  name: "open",
  description: "o",
  run: async (ctx) => {
    await ctx.showModal(RichModal, { ticket: "42" });
    // @ts-expect-error - `ticket` must be a string
    await ctx.showModal(RichModal, { ticket: 42 });
  },
});

/* --------------------------- typed customId unions ------------------------ */

defineButton({
  id: "decide",
  params: { action: p.oneOf("approve", "reject") },
  run: (ctx) => {
    type _o1 = Expect<Equal<typeof ctx.params.action, "approve" | "reject">>;
  },
});

/* ------------------- built-in services are typed out of the box ----------- */

defineCommand({
  name: "svc",
  description: "s",
  run: async (ctx) => {
    type _s1 = Expect<Equal<typeof ctx.services.store, KVStore>>;
    const total: number = await ctx.services.store.increment("hits");
    void total;
  },
});

/* ------------- defineService types deps from the ServiceMap --------------- */

defineService("report", {
  deps: ["store", "somethingElse"],
  factory: (deps) => {
    type _d1 = Expect<Equal<typeof deps.store, KVStore>>;
    type _d2 = Expect<Equal<typeof deps.somethingElse, unknown>>;
    return {};
  },
});

/* ------------- an autocomplete handler is typed without annotations ------- */

defineCommand({
  name: "ac",
  description: "a",
  options: {
    category: s.string({ required: true }),
    item: s.string({
      autocomplete: (ctx) => {
        type _a1 = Expect<Equal<typeof ctx.value, string>>;
        type _a2 = Expect<Equal<typeof ctx.options.category, string | number | boolean | undefined>>;
        type _a3 = Expect<Equal<typeof ctx.guildId, string | null>>;
        return [ctx.value];
      },
    }),
    amount: s.integer({ autocomplete: () => [1, 2, 3] }),
  },
  run: (ctx) => {
    type _a4 = Expect<Equal<typeof ctx.options.item, string | undefined>>;
    type _a5 = Expect<Equal<typeof ctx.options.amount, number | undefined>>;
  },
});

/* ---------- the deprecated select names give the same types as the new ---- */

const Picked = defineStringSelect({ id: "pick", params: { page: p.number }, run: () => undefined });
type _s1 = Expect<Equal<typeof Picked, StringSelectDefinition<{ page: typeof p.number }>>>;
type _s2 = Expect<Equal<SelectMenuDefinition<{ page: typeof p.number }>, StringSelectDefinition<{ page: typeof p.number }>>>;
type _s3 = Expect<Equal<typeof defineSelectMenu, typeof defineStringSelect>>;

/* ----------------------- color fields and menu items ---------------------- */

const colorFields = {
  accent: field.color({ label: "Accent", required: true }),
  other: field.color({ label: "Other" }),
};
type Colors = InferFields<typeof colorFields>;
type _color1 = Expect<Equal<Colors["accent"], number>>;
type _color2 = Expect<Equal<Colors["other"], number | undefined>>;

const Archive = defineMenuItem({
  id: "ticket:archive",
  label: "Archive",
  params: { ticketId: p.string, page: p.number },
  run: (ctx) => {
    type _m1 = Expect<Equal<typeof ctx.params.ticketId, string>>;
    type _m2 = Expect<Equal<typeof ctx.params.page, number>>;
    void ctx.update.disable();
  },
});
Archive.build({ ticketId: "1", page: 2 });
// @ts-expect-error a param is missing
Archive.build({ ticketId: "1" });
// @ts-expect-error the label is required by Discord
defineMenuItem({ id: "x", run: () => undefined });

// A row mixes buttons and an overflow menu, and goes anywhere a row goes.
const button = new ButtonBuilder();
const mixed = ui.row(button, ui.menu(Archive.build({ ticketId: "1", page: 2 })));
type _row1 = Expect<Equal<typeof mixed, ActionRowBuilder<ButtonBuilder | OverflowMenuBuilder>>>;
const plain = ui.row<ButtonBuilder>(button);
type _row2 = Expect<Equal<typeof plain, ActionRowBuilder<ButtonBuilder>>>;
ui.container({}, mixed, ui.row(button));
const message: BaseMessageOptions = { components: [mixed, ui.row(button)] };
void message;
