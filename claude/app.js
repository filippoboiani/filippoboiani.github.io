"use strict";
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];

/* Cache simulator. Sizes are in thousands of tokens. `hot` means: not cached, so full price next time. */
const fresh = () => ({ sys: { n: 4, hot: true }, proj: { n: 2, hot: true }, old: 0, oldHot: true, add: 0 });
let s = fresh();
const k = (n) => (n ? `${Math.round(n * 10) / 10}k` : "0");
const chat = () => s.old + s.add;
const split = () => {
  const full = (s.sys.hot ? s.sys.n : 0) + (s.proj.hot ? s.proj.n : 0) + (s.oldHot ? s.old : 0) + s.add;
  return { full, cached: s.sys.n + s.proj.n + chat() - full };
};
const settle = () => { s.old = chat(); s.add = 0; s.sys.hot = s.proj.hot = s.oldHot = false; };
const chill = () => { s.sys.hot = s.proj.hot = s.oldHot = true; };
const act = {
  send() { s.add += 1; const c = split(); settle(); return `That message cost ${k(c.full)} tokens at full price and ${k(c.cached)} from the cache. Now everything is cached.`; },
  log() { s.add += 20; return "The log adds 20k tokens. They stay in the session, and every later message carries them."; },
  agent() { s.add += 0.5; return "The subagent reads the log in its own context, with its own tokens. Only a 0.5k summary comes back here."; },
  model() { chill(); return "Each model has its own cache. The next message pays the full price for everything. Switch at the start of a session."; },
  wait() { chill(); return "The cache expired during the break. The next message pays the full price for everything."; },
  rewind() {
    if (!chat()) return "There is nothing to rewind. Send a message first.";
    if (s.add) s.add = 0; else s.old = Math.max(0, s.old - Math.max(1, s.old / 2));
    return "The last part of the chat is gone. What is left keeps its cache state, so a rewind is cheap.";
  },
  compact() {
    if (chat() <= 2) return "The chat is still too short to compact. Read a huge log or send more messages first.";
    const c = split(), was = chat();
    s.old = 2; s.add = 0; s.sys.hot = false; s.proj.hot = s.oldHot = true;
    return `The chat went from ${k(was)} to 2k. To write the summary, Claude read ${k(c.full)} at full price and ${k(c.cached)} from the cache. ${c.cached ? "" : "After a break, that is expensive."}`;
  },
  clear() { s.old = s.add = 0; s.proj.hot = true; return "The chat is empty, and it cost nothing. Your rules load again with the next message."; },
  reset() { s = fresh(); return "This is a new session. Nothing is cached yet, so the first message pays for everything. Click “Send a message” to see the blocks turn green."; },
};
function draw() {
  const parts = [["Claude's setup", s.sys.n, s.sys.hot], ["Your rules", s.proj.n, s.proj.hot], ["Chat so far", s.old, s.oldHot], ["New", s.add, true]].filter((p) => p[1]);
  const total = parts.reduce((t, p) => t + p[1], 0), room = Math.max(30, total);
  $("#bar").replaceChildren(...parts.map(([name, n, hot]) => {
    const d = document.createElement("div"), b = document.createElement("b");
    d.className = hot ? "hot" : ""; d.style.flexBasis = `${(n / room) * 100}%`; b.textContent = k(n); d.append(b, name); d.title = `${name}: ${k(n)}`;
    return d;
  }));
  const next = split(); $("#n-full").textContent = `${k(next.full)} tokens`; $("#n-ok").textContent = `${k(next.cached)} tokens`;
  $("#bar").setAttribute("aria-label", parts.map(([name, n, hot]) => `${name}: ${k(n)} tokens, ${hot ? "full price" : "cached"}`).join(". "));
}
$("#simulator").addEventListener("click", (e) => { const a = e.target.dataset.a; if (a) { $("#say").textContent = act[a](); draw(); } });
$("#say").textContent = act.reset(); draw();

/* CLAUDE.md builder */
const RULES = [
  ["Answers", "Give me short answers", "Give the answer first. Keep it under 100 words, unless I ask for more.", 1],
  ["Answers", "Use simple words", "Use short sentences and simple words. Explain a technical term the first time you use it."],
  ["Answers", "Decide small things for me", "Ask only when you are blocked. Else choose a default and say which one in one line.", 1],
  ["Work", "Prove that it works", "Work is not done until a test, a build or a screenshot shows it. Show me the proof.", 1],
  ["Work", "Find the cause of a bug first", "Before a fix, list the likely causes and check them. Fix only the confirmed cause.", 1],
  ["Work", "Keep changes small", "Make the smallest change that solves the problem. Do not add features that I did not ask for."],
  ["Work", "Ask before publishing or deleting", "Ask before you push, publish, send or delete anything."],
  ["Tokens", "Save tokens on output", "Limit command output with `head`, `tail` or quiet flags. Show only failures from tests.", 1],
  ["Tokens", "Read less", "Read only the lines you need. Do not read a file again when its content is in context."],
  ["Tokens", "Use subagents for wide searches", "Use a subagent for wide searches and long logs. Return a short summary."],
  ["Tokens", "Remind me to clear", "Suggest `/clear` when I start an unrelated task."],
];
RULES.forEach(([, label, , on]) => {
  const l = document.createElement("label"), i = document.createElement("input");
  i.type = "checkbox"; i.checked = !!on; l.append(i, label); $("#picks").append(l);
});
function build() {
  const on = $$("#picks input").map((i) => i.checked), picked = RULES.filter((_, i) => on[i]);
  $("#out").textContent = picked.length
    ? "# My rules\n" + [...new Set(picked.map((r) => r[0]))].map((g) => `\n## ${g}\n\n` + picked.filter((r) => r[0] === g).map((r) => `- ${r[2]}\n`).join("")).join("")
    : "Pick at least one rule.";
}
$("#picks").addEventListener("change", build); build();

/* Where should this go? */
const CASES = [
  ["A fact for every session", "CLAUDE.md. Claude reads it at each start. Example: the command that runs your tests."],
  ["A rule for one folder", "A file in .claude/rules/ with a paths filter. It loads only when Claude works on those files."],
  ["A job I repeat", "A skill. Claude sees only the description until the job comes up."],
  ["Something that must always happen", "A hook. Claude Code runs it every time, for example a formatter after each edit."],
  ["Something Claude must never touch", "A deny rule in .claude/settings.json. It holds in every permission mode."],
  ["A noisy side job", "A subagent. The noise stays in its context, and you get a summary."],
  ["Data in another app", "A command-line tool if there is one, such as gh for GitHub. If not, an MCP server."],
  ["A wish for today only", "Your prompt. Do not write it down anywhere."],
];
CASES.forEach(([label, text], i) => {
  const b = document.createElement("button");
  b.textContent = label; b.setAttribute("aria-pressed", !i);
  b.onclick = () => { $$("#cases button").forEach((x) => x.setAttribute("aria-pressed", x === b)); $("#answer").textContent = text; };
  $("#cases").append(b);
});
$("#answer").textContent = CASES[0][1];

/* Copy buttons */
$$("main pre").forEach((pre) => {
  const box = document.createElement("div"), b = document.createElement("button");
  box.className = "box"; b.className = "copy"; b.textContent = "Copy";
  pre.replaceWith(box); box.append(pre, b);
  b.onclick = async () => {
    try { await navigator.clipboard.writeText(pre.textContent); b.textContent = "Copied"; }
    catch { getSelection().selectAllChildren(pre); b.textContent = "Press Ctrl/Cmd+C"; }
    setTimeout(() => { b.textContent = "Copy"; }, 1500);
  };
});

/* Search, level filter, open all */
const tips = $$(".tip"), text = new Map(tips.map((t) => [t, (t.textContent + " " + t.closest(".topic").querySelector("h2").textContent).toLowerCase()]));
let level = "all";
const LEVELS = { start: "Day one", daily: "Every day", power: "Advanced" };
tips.forEach((t) => { const tag = document.createElement("span"); tag.className = `tag ${t.dataset.level}`; tag.textContent = LEVELS[t.dataset.level]; t.querySelector("summary").append(tag); });

const shown = () => tips.filter((t) => !t.hidden);
const label = () => { $("#expand").textContent = shown().length && shown().every((t) => t.open) ? "Close all" : "Open all"; };
function filter() {
  const words = $("#q").value.toLowerCase().split(/\s+/).filter(Boolean), all = !words.length && level === "all";
  tips.forEach((t) => { t.hidden = !((level === "all" || t.dataset.level === level) && words.every((w) => text.get(t).includes(w))); });
  $$(".topic .lab, .topic .keep").forEach((x) => { x.hidden = !(all || (level === "start" && !words.length && x.closest("#first-day"))); });
  $$(".topic").forEach((s) => { s.hidden = !all && !s.querySelector(".tip:not([hidden])"); $(`nav a[href="#${s.id}"]`).hidden = s.hidden; });
  $("#count").textContent = `${shown().length} ${shown().length === 1 ? "tip" : "tips"}`; $("#none").hidden = shown().length > 0; label();
}
$("#q").addEventListener("input", filter);
$(".levels").addEventListener("click", (e) => {
  if (!e.target.dataset.level) return;
  level = e.target.dataset.level; $$(".levels button").forEach((b) => b.setAttribute("aria-pressed", b === e.target)); filter();
});
$("#expand").onclick = () => { const open = !shown().every((t) => t.open); shown().forEach((t) => { t.open = open; }); };
tips.forEach((t) => t.addEventListener("toggle", label));
addEventListener("keydown", (e) => {
  if (e.key === "/" && !e.target.matches("input")) { e.preventDefault(); $("#q").focus(); }
  if (e.key === "Escape" && e.target.id === "q") { $("#q").value = ""; filter(); }
});
const openHash = () => { const t = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (t && t.matches(".tip")) { t.open = true; t.scrollIntoView(); } };
addEventListener("hashchange", openHash); filter(); openHash();

/* Mark the topic on screen in the menu. On a phone the menu scrolls sideways, so keep the mark in view. */
const nav = $("nav"), spy = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  nav.querySelectorAll("a").forEach((a) => {
    const on = a.hash === `#${e.target.id}`; on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
    if (on) nav.scrollTo({ left: a.offsetLeft - nav.offsetLeft - 20 });
  });
}), { rootMargin: "-22% 0px -72%" });
$$(".topic").forEach((s) => spy.observe(s));

/* First-day ticks */
const boxes = $$("#first input");
try { (JSON.parse(localStorage.getItem("claude-first")) || []).forEach((v, i) => { if (boxes[i]) boxes[i].checked = v; }); } catch { /* storage is off */ }
$("#first").addEventListener("change", () => { try { localStorage.setItem("claude-first", JSON.stringify(boxes.map((b) => b.checked))); } catch { /* storage is off */ } });
