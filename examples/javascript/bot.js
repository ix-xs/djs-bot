// A complete bot in plain CommonJS JavaScript - no build step, no TypeScript.
// You still get full editor autocomplete & type hints from the shipped types.
//
//   node bot.js            (or)  npx djs-bot dev bot.js
const { defineBot } = require("@ix-xs/djs-bot");

// The token, the application id and the test server id come from
// DISCORD_TOKEN, DISCORD_CLIENT_ID and DISCORD_DEV_GUILD, in .env.
const bot = defineBot({
  features: `${__dirname}/features`, // CommonJS __dirname
  intents: "auto",
});

module.exports = bot;

// Start only when run directly (the CLI imports this file for tooling).
if (!process.env.DJSBOT_CLI) bot.start();
