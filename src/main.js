import { Telegraf, Markup } from "telegraf";
import { config } from "dotenv";

config();
const bot = new Telegraf(process.env.BOT_TOKEN);

const mainMenu = [
  ["Budjet bo‘limlari", "Balansim"],
  ["Ovoz berish", "Mening fikrim"],
];

const budgets = {
  education: { name: "Ta’lim", spent: 120000000, allocated: 200000000 },
  health: { name: "Tibbiyot", spent: 80000000, allocated: 150000000 },
  infra: { name: "Infratuzilma", spent: 50000000, allocated: 120000000 },
};

const users = {};

function ensureUser(userId) {
  if (!users[userId]) {
    users[userId] = { balance: 10, voted: false, voteFor: null, feedback: [] };
  }
}

bot.start((ctx) => {
  const userId = ctx.from.id;
  ensureUser(userId);
  ctx.reply(
    "Open Budget botiga xush kelibsiz. Davlat budjeti ochiq va shaffof tarzda.",
    Markup.keyboard(mainMenu).resize()
  );
});

bot.hears("Budjet bo‘limlari", (ctx) => {
  const buttons = Object.keys(budgets).map((key) => [
    Markup.button.callback(budgets[key].name, `cat_${key}`),
  ]);
  buttons.push([Markup.button.callback("⬅️ Orqaga", "back_main")]);
  ctx.reply("Bo‘limni tanlang:", Markup.inlineKeyboard(buttons));
});

bot.action(/cat_(.+)/, (ctx) => {
  const key = ctx.match[1];
  const budget = budgets[key];
  const remain = budget.allocated - budget.spent;
  ctx.reply(
    `${budget.name}\nAjratilgan: ${budget.allocated}\nSarflangan: ${budget.spent}\nQoldiq: ${remain}`,
    Markup.inlineKeyboard([
      [Markup.button.callback("Ovoz berish", `vote_${key}`)],
      [Markup.button.callback("⬅️ Orqaga", "back_budget")],
    ])
  );
});

bot.action("back_budget", (ctx) => {
  const buttons = Object.keys(budgets).map((key) => [
    Markup.button.callback(budgets[key].name, `cat_${key}`),
  ]);
  buttons.push([Markup.button.callback("⬅️ Orqaga", "back_main")]);
  ctx.reply("Bo‘limni tanlang:", Markup.inlineKeyboard(buttons));
});

bot.action(/vote_(.+)/, (ctx) => {
  const key = ctx.match[1];
  const userId = ctx.from.id;
  ensureUser(userId);

  if (users[userId].voted) {
    return ctx.answerCbQuery("❗ Siz allaqachon ovoz bergansiz");
  }

  if (users[userId].balance <= 0) {
    return ctx.answerCbQuery("Balansingizda ovoz yo‘q");
  }

  users[userId].balance -= 1;
  users[userId].voted = true;
  users[userId].voteFor = key;
  ctx.answerCbQuery(`${budgets[key].name} uchun ovoz berdingiz ✅`);
});

bot.hears("Balansim", (ctx) => {
  const userId = ctx.from.id;
  ensureUser(userId);
  const balance = users[userId].balance;
  const voteFor = users[userId].voteFor
    ? `\nSiz ovoz bergan bo‘lim: ${budgets[users[userId].voteFor].name}`
    : "";
  ctx.reply(`Sizning balansingiz: ${balance} ovoz${voteFor}`);
});

bot.hears("Ovoz berish", (ctx) => {
  const buttons = Object.keys(budgets).map((key) => [
    Markup.button.callback(budgets[key].name, `vote_${key}`),
  ]);
  buttons.push([Markup.button.callback("⬅️ Orqaga", "back_main")]);
  ctx.reply(
    "Qaysi bo‘limga ovoz bermoqchisiz?",
    Markup.inlineKeyboard(buttons)
  );
});

bot.hears("Mening fikrim", (ctx) => {
  ctx.reply("Fikringizni yuboring, biz uni qayd etamiz.");
});

bot.on("text", (ctx) => {
  const userId = ctx.from.id;
  ensureUser(userId);

  if (!mainMenu.flat().includes(ctx.message.text)) {
    users[userId].feedback.push(ctx.message.text);
    ctx.reply("✅ Fikringiz saqlandi, rahmat!");
  }
});

bot.action("back_main", (ctx) => {
  ctx.reply("Asosiy menyu", Markup.keyboard(mainMenu).resize());
});

bot.launch();
console.log("Bot ishga tushdi");

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
