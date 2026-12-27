import { afterEach, describe, it, expect, vi } from "vitest";
import { Client, Events } from "discord.js";
import { defineBot, defineButton, defineCommand, defineEvent, definePlugin, defineService, type Bot, type BotConfig } from "../src/index.js";
import { fakeInteraction, methods } from "./fakes.js";

afterEach(() => vi.restoreAllMocks());

const TOKEN = "a.b.c";
const signals = () => process.listenerCount("SIGINT") + process.listenerCount("uncaughtException");

/** Starts a bot whose client never touches the network. */
async function start(config: BotConfig): Promise<{ bot: Bot; client: Client; click(customId: string): ReturnType<typeof fakeInteraction> }> {
  vi.spyOn(Client.prototype, "login").mockResolvedValue(TOKEN);
  vi.spyOn(Client.prototype, "destroy").mockResolvedValue(undefined);
  const bot = defineBot({ token: TOKEN, logger: { level: "silent" }, ...config });
  await bot.start();
  const client = bot.client as Client;
  return {
    bot,
    client,
    click(customId) {
      const i = fakeInteraction({ kind: "button", customId });
      client.emit(Events.InteractionCreate, i as never);
      return i;
    },
  };
}

describe("bot.start()", () => {
  it("leaves nothing behind when Discord refuses the connection, and can be called again", async () => {
    const login = vi.spyOn(Client.prototype, "login").mockRejectedValueOnce(new Error("An invalid token was provided."));
    const destroy = vi.spyOn(Client.prototype, "destroy").mockResolvedValue(undefined);
    const before = signals();
    const bot = defineBot({ token: TOKEN, logger: { level: "silent" } });

    await expect(bot.start()).rejects.toThrow("invalid token");
    expect(signals()).toBe(before);
    expect(destroy).toHaveBeenCalledOnce();
    expect(() => bot.client).toThrow("not started");

    login.mockResolvedValueOnce(TOKEN); // it used to return at once, as if started
    await bot.start();
    expect(login).toHaveBeenCalledTimes(2);
    await bot.shutdown();
    expect(signals()).toBe(before);
  });

  it("names the privileged intents Discord refused", async () => {
    vi.spyOn(Client.prototype, "login").mockRejectedValueOnce(new Error("Used disallowed intents"));
    vi.spyOn(Client.prototype, "destroy").mockResolvedValue(undefined);
    const bot = defineBot({ token: TOKEN, logger: { level: "silent" }, features: [defineEvent("guildMemberAdd", () => undefined)] });
    await expect(bot.start()).rejects.toMatchObject({ code: "DJSBOT_E070", message: expect.stringContaining("GuildMembers") });
  });

  it("connects once for concurrent callers", async () => {
    const { bot } = await start({});
    const login = vi.mocked(Client.prototype.login);
    await bot.shutdown();
    login.mockClear();
    const other = defineBot({ token: TOKEN, logger: { level: "silent" } });
    await Promise.all([other.start(), other.start()]);
    expect(login).toHaveBeenCalledOnce();
    await other.shutdown();
  });
});

describe("bot.shutdown()", () => {
  it("waits for the running handlers before the services go, and takes nothing new", async () => {
    const order: string[] = [];
    let release!: () => void;
    const work = new Promise<void>((resolve) => (release = resolve));
    const { bot, click } = await start({
      features: [
        defineService("db", { deps: [], factory: () => ({}), dispose: () => void order.push("db closed") }),
        defineButton({
          id: "slow",
          run: async (ctx) => {
            await work;
            order.push("handler done");
            await ctx.reply("ok");
          },
        }),
      ],
    });
    const running = click("slow");
    await new Promise((resolve) => setImmediate(resolve));

    const stopped = bot.shutdown();
    const refused = click("slow");
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(order).toEqual([]);
    release();
    await stopped;
    expect(order).toEqual(["handler done", "db closed"]);
    expect(methods(running)).toEqual(["reply"]);
    expect(methods(refused)).toEqual([]);
  });

  it("does not wait for the handler that asked for it", async () => {
    let bot!: Bot;
    const Stop = defineCommand({ name: "stop", description: "Stop the bot", run: () => bot.shutdown() });
    const started = await start({ features: [Stop] });
    bot = started.bot;
    const begin = performance.now();
    started.client.emit(Events.InteractionCreate, fakeInteraction({ commandName: "stop" }) as never);
    await new Promise((resolve) => setImmediate(resolve));
    await bot.shutdown(); // the same shutdown, seen from outside
    expect(performance.now() - begin).toBeLessThan(2_000);
  });

  it("happens once, however many times it is called", async () => {
    const hook = vi.fn();
    const teardown = vi.fn();
    const { bot } = await start({
      plugins: [definePlugin({ name: "probe", setup: (app) => void app.hooks.onShutdown(hook), teardown })],
    });
    await Promise.all([bot.shutdown(), bot.shutdown()]);
    await bot.shutdown();
    expect(hook).toHaveBeenCalledOnce();
    expect(teardown).toHaveBeenCalledOnce();
  });
});
