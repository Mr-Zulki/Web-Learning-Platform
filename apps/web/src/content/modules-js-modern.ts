import { test } from "../lib/test-utils";
import type { Challenge } from "../lib/types";
import { jsBase } from "./js-base";

export const jsModernChallenges: Challenge[] = [
  {
    id: "js-errors-1",
    title: "Error Handling and Debugging",
    objective:
      "Fail loudly but safely. Wrap risky code in try/catch/finally, throw useful errors, and confirm the captured console output without any uncaught script error.",
    bullets: [
      "`try` runs the block; `catch` handles the error; `finally` always runs",
      "`throw new Error(\"message\")` creates a catchable error",
      "`RangeError` and `TypeError` signal the wrong value type or range",
      "The runner captures console output and uncaught errors for assertions",
    ],
    syntax: [
      { code: "try { … } catch (error) { … } finally { … }", kind: "Try", description: "Handle and guarantee cleanup." },
      { code: 'throw new Error("Message");', kind: "Throw", description: "Creates an Error instance." },
      { code: "if (raw < 0 || raw > 100) throw new RangeError(\"...\");", kind: "Range", description: "Rejects an out-of-range value." },
      { code: 'console.error("Validation finished");', kind: "Debug", description: "Logs for the developer console." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Score validation</h2>
  <p id="results"></p>
</section>`,
      css: `${jsBase}

#results {
  padding: 14px 18px;
  border-radius: 12px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
}`,
      js: `// TODO: write parseScore(raw) that throws on bad input, then attempt(88),
// attempt("88") and attempt(120) inside try/catch/finally.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Score validation</h2>
  <p id="results"></p>
</section>`,
      css: `${jsBase}

#results {
  padding: 14px 18px;
  border-radius: 12px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
}`,
      js: `function parseScore(raw) {
  if (typeof raw !== "number") throw new TypeError("Score must be a number");
  if (raw < 0 || raw > 100) throw new RangeError("Score must be between 0 and 100");
  return raw;
}

const results = [];

function attempt(raw) {
  try {
    const score = parseScore(raw);
    results.push("ok:" + score);
  } catch (error) {
    results.push(error.name + ": " + error.message);
  } finally {
    results.push("checked");
  }
}

attempt(88);
attempt("88");
attempt(120);

document.querySelector("#results").textContent = results.join(" | ");

console.error("Validation finished");
`,
    },
    assertions: [
      test("values", "Valid input, a wrong type and a wrong range", (ctx) =>
        ctx.text("#results") ===
        "ok:88 | checked | TypeError: Score must be a number | checked | RangeError: Score must be between 0 and 100 | checked",
      ),
      test("finally", "finally runs after every attempt", (ctx) =>
        ctx.text("#results").split(" | ").filter((item) => item === "checked").length === 3,
      ),
      test("debug", "The debug output is captured", (ctx) => ctx.logs.includes("Validation finished")),
      test("clean", "No uncaught errors are recorded", (ctx) => ctx.errors.length === 0),
    ],
  },
  {
    id: "js-json-1",
    title: "JSON and Local Storage",
    objective:
      "Persist data the learner can reload. Store an array of notes in localStorage, read it back with JSON, and clear it when asked.",
    bullets: [
      "`JSON.stringify` turns a value into a JSON string",
      "`JSON.parse` turns a stored JSON string back into a value",
      "The sandbox provides an in-memory localStorage so storage works offline",
      "`localStorage.setItem` / `getItem` / `removeItem` are the storage API",
    ],
    syntax: [
      { code: "localStorage.setItem(\"key\", JSON.stringify(value));", kind: "Save", description: "Stores a JSON string." },
      { code: "const value = JSON.parse(localStorage.getItem(\"key\"));", kind: "Load", description: "Reads and parses the stored JSON." },
      { code: "localStorage.removeItem(\"key\");", kind: "Remove", description: "Deletes the stored string." },
      { code: 'localStorage.getItem("key")', kind: "Get", description: "Returns null when the key is absent." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Note keeper</h2>
  <input id="note" type="text" placeholder="Write a note" />
  <div>
    <button id="save" type="button">Save</button>
    <button id="load" type="button">Load</button>
    <button id="clear" type="button">Clear</button>
  </div>
  <p id="output">No note stored.</p>
</section>`,
      css: `${jsBase}

#note {
  display: block;
  margin: 14px 0;
}

#save,
#load,
#clear {
  margin-right: 8px;
}

#output {
  padding: 10px 12px;
  border-radius: 10px;
  background-color: #EDE8F5;
  font-size: 13px;
  color: #233A87;
}`,
      js: `// TODO: read the stored notes, save new notes as a JSON array,
// load them back into #output, and clear the storage key.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Note keeper</h2>
  <input id="note" type="text" placeholder="Write a note" />
  <div>
    <button id="save" type="button">Save</button>
    <button id="load" type="button">Load</button>
    <button id="clear" type="button">Clear</button>
  </div>
  <p id="output">No note stored.</p>
</section>`,
      css: `${jsBase}

#note {
  display: block;
  margin: 14px 0;
}

#save,
#load,
#clear {
  margin-right: 8px;
}

#output {
  padding: 10px 12px;
  border-radius: 10px;
  background-color: #EDE8F5;
  font-size: 13px;
  color: #233A87;
}`,
      js: `const KEY = "codecraft.note";
const input = document.querySelector("#note");
const output = document.querySelector("#output");

function readNotes() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    return [];
  }
}

function save() {
  const text = input.value.trim();
  if (!text) return;
  const notes = readNotes();
  notes.push(text);
  localStorage.setItem(KEY, JSON.stringify(notes));
  output.textContent = \`Saved \${notes.length} note(s).\`;
}

document.querySelector("#save").addEventListener("click", save);

document.querySelector("#load").addEventListener("click", () => {
  const notes = readNotes();
  output.textContent = notes.length ? notes.join(" · ") : "No note stored.";
});

document.querySelector("#clear").addEventListener("click", () => {
  localStorage.removeItem(KEY);
  output.textContent = "Storage cleared.";
});

if (readNotes().length) {
  output.textContent = readNotes().join(" · ");
}
`,
    },
    assertions: [
      test("empty", "An empty storage reports nothing", (ctx) => ctx.text("#output") === "No note stored."),
      test("save", "A new note is saved as JSON", (ctx) =>
        ctx.input("#note", "Write a note") &&
        ctx.click("#save") &&
        ctx.text("#output") === "Saved 1 note(s)." &&
        ctx.storage["codecraft.note"] === '["Write a note"]',
      ),
      test("load", "Stored notes are loaded back", (ctx) =>
        ctx.click("#load") && ctx.text("#output") === "Write a note",
      ),
      test("second", "A second note is appended", (ctx) =>
        ctx.input("#note", "Finish the JS track") &&
        ctx.click("#save") &&
        ctx.text("#output") === "Saved 2 note(s)." &&
        ctx.storage["codecraft.note"] === '["Write a note","Finish the JS track"]',
      ),
      test("clear", "Clearing removes the key", (ctx) =>
        ctx.click("#clear") &&
        ctx.text("#output") === "Storage cleared." &&
        !Object.prototype.hasOwnProperty.call(ctx.storage, "codecraft.note"),
      ),
    ],
  },
  {
    id: "js-async-1",
    title: "Promises and Async/Await",
    objective:
      "Handle asynchronous work without blocking. Chain Promise callbacks, combine independent work with Promise.all, and use await to read the result of an earlier step.",
    bullets: [
      "A promise resolves when its async work finishes",
      "`await` waits for the value instead of reacting to .then() chains",
      "Promise.all waits for several promises at the same time",
      "Try/catch around await reports a rejected step as an error",
    ],
    syntax: [
      { code: "const p = wait(10).then(() => \"ready\");", kind: "Promise", description: "Creates a promise that resolves later." },
      { code: "const first = await wait(10);", kind: "await", description: "Waits for the value." },
      { code: "const [a, b] = await Promise.all([p1, p2]);", kind: "all", description: "Runs several promises together." },
      { code: "try { … await step(); } catch (error) { … }", kind: "catch", description: "Handles a rejected await." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Async steps</h2>
  <p id="status">Idle</p>
  <p id="error">—</p>
  <p id="done">pending</p>
</section>`,
      css: `${jsBase}

#status,
#error,
#done {
  padding: 10px 12px;
  border-radius: 10px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  font-size: 13px;
}`,
      js: `function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function loadStep(name, ms) {
  return wait(ms).then(() => name);
}

// TODO: load one step, load two in parallel with Promise.all, then load a
// failing step inside try/catch/finally.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Async steps</h2>
  <p id="status">Idle</p>
  <p id="error">—</p>
  <p id="done">pending</p>
</section>`,
      css: `${jsBase}

#status,
#error,
#done {
  padding: 10px 12px;
  border-radius: 10px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  font-size: 13px;
}`,
      js: `function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function loadStep(name, ms, fail = false) {
  return wait(ms).then(() => {
    if (fail) throw new Error(name + " failed");
    return name;
  });
}

async function run() {
  const first = await loadStep("load lessons", 10);
  const [profile, stats] = await Promise.all([
    loadStep("load profile", 10),
    loadStep("load stats", 10),
  ]);

  document.querySelector("#status").textContent = \`\${first} → \${profile} + \${stats}\`;

  try {
    await loadStep("save draft", 10, true);
  } catch (error) {
    document.querySelector("#error").textContent = error.message;
  } finally {
    document.querySelector("#done").textContent = "complete";
  }
}

run();
`,
    },
    assertions: [
      test("await", "await resolves one step", (ctx) =>
        ctx.text("#status") === "load lessons → load profile + load stats"),
      test("catch", "A rejected await is caught", (ctx) => ctx.text("#error") === "save draft failed"),
      test("finally", "The finally block runs", (ctx) => ctx.text("#done") === "complete"),
      test("clean", "No unhandled rejections are recorded", (ctx) => ctx.errors.length === 0),
    ],
  },
  {
    id: "js-fetch-1",
    title: "Fetch API and Working with Data",
    objective:
      "Load data from a server. Use fetch to get a JSON response, check `response.ok`, parse with response.json(), and handle a failed request.",
    bullets: [
      "fetch returns a promise that settles with a Response",
      "response.ok is true only for status codes in the 2xx range",
      "await response.json() reads the response body as JSON",
      "Wrap the whole flow in try/catch and write the error into the page",
    ],
    syntax: [
      { code: 'const response = await fetch("https://api.codecraft.dev/lessons");', kind: "fetch", description: "Requests a URL." },
      { code: 'if (!response.ok) throw new Error("Bad response");', kind: "ok", description: "Checks the status." },
      { code: 'const lessons = await response.json();', kind: "json", description: "Parses the JSON body." },
      { code: "try { … } catch (error) { … }", kind: "catch", description: "Handles a rejected request." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Fetch lessons</h2>
  <p id="status">Idle</p>
  <ul id="lessons"></ul>
  <p id="error">—</p>
  <button id="reload" type="button">Reload lessons</button>
  <button id="fail" type="button">Fail request</button>
</section>`,
      css: `${jsBase}

#lessons {
  margin: 12px 0;
  padding: 0;
  list-style: none;
}

#lessons li {
  padding: 6px 0;
  font-size: 14px;
  color: #385BAC;
}

#status,
#error {
  padding: 10px 12px;
  border-radius: 10px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  font-size: 13px;
}`,
      js: `// TODO: fetch the lessons fixture, render each lesson title and minutes,
// then add a button that requests a missing endpoint to show the 404 path.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Fetch lessons</h2>
  <p id="status">Idle</p>
  <ul id="lessons"></ul>
  <p id="error">—</p>
  <button id="reload" type="button">Reload lessons</button>
  <button id="fail" type="button">Fail request</button>
</section>`,
      css: `${jsBase}

#lessons {
  margin: 12px 0;
  padding: 0;
  list-style: none;
}

#lessons li {
  padding: 6px 0;
  font-size: 14px;
  color: #385BAC;
}

#status,
#error {
  padding: 10px 12px;
  border-radius: 10px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  font-size: 13px;
}`,
      js: `const status = document.querySelector("#status");
const list = document.querySelector("#lessons");
const errorBox = document.querySelector("#error");

async function loadLessons() {
  status.textContent = "Loading…";
  try {
    const response = await fetch("https://api.codecraft.dev/lessons");
    if (!response.ok) throw new Error("Request failed: " + response.status);
    const lessons = await response.json();
    list.replaceChildren(
      ...lessons.map((lesson) => {
        const row = document.createElement("li");
        row.textContent = lesson.title + " · " + lesson.minutes + " min";
        return row;
      })
    );
    status.textContent = lessons.length + " lessons loaded";
  } catch (error) {
    status.textContent = "Could not load lessons";
    errorBox.textContent = (error && error.message) || String(error);
  }
}

document.querySelector("#reload").addEventListener("click", loadLessons);

document.querySelector("#fail").addEventListener("click", async () => {
  try {
    const response = await fetch("https://api.codecraft.dev/missing");
    if (!response.ok) throw new Error("Request failed: " + response.status);
  } catch (error) {
    errorBox.textContent = (error && error.message) || String(error);
  }
});

loadLessons();
`,
    },
    assertions: [
      test("rows", "Each fetched lesson becomes a list item", (ctx) =>
        ctx.count("#lessons li") === 4 && ctx.text("#lessons li") === "HTML Foundations · 12 min",
      ),
      test("status", "The success status reports the count", (ctx) =>
        ctx.text("#status") === "4 lessons loaded",
      ),
      test("error", "No error is shown on success", (ctx) => ctx.text("#error") === "—"),
      {
        id: "fail",
        label: "A failed request reports the error",
        check: async (ctx) => {
          ctx.click("#fail");
          await new Promise((resolve) => setTimeout(resolve, 50));
          return ctx.text("#error") === "Request failed: 404";
        },
      },
    ],
  },
  {
    id: "js-project-1",
    title: "Final JavaScript Project",
    objective:
      "Ship a small tracker. Load lessons from the fetch fixture, remember completed lessons in localStorage, let the learner toggle completion, filter the view, and show progress.",
    bullets: [
      "Load data once, then render from a state array",
      "Toggle a task and persist the completed ids",
      "A filter lets the learner show all lessons or only open ones",
      "Progress counts completed lessons from the state",
    ],
    syntax: [
      { code: "const data = await response.json();", kind: "fetch", description: "Loads the lesson data." },
      { code: 'const doneIds = JSON.parse(localStorage.getItem(KEY) ?? "[]");', kind: "storage", description: "Reads saved completion ids." },
      { code: "task.done = !task.done;", kind: "Toggle", description: "Flips the stored state." },
      { code: "localStorage.setItem(KEY, JSON.stringify(doneIds));", kind: "save", description: "Persists the ids." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Lesson tracker</h2>
  <p id="status">Loading…</p>
  <div class="toolbar">
    <button id="filter-all" type="button">All</button>
    <button id="filter-open" type="button">Open</button>
  </div>
  <ul id="tracker"></ul>
  <p id="progress">0 of 0 complete</p>
</section>`,
      css: `${jsBase}

.toolbar {
  display: flex;
  gap: 8px;
}

#tracker {
  margin: 14px 0;
  padding: 0;
  list-style: none;
}

#tracker li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  margin-bottom: 8px;
  border-radius: 10px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  font-size: 14px;
}

.task--done {
  color: #757682;
  text-decoration: line-through;
}

.toggle {
  padding: 4px 10px;
  font-size: 12px;
}

#progress {
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  color: #757682;
}`,
      js: `// TODO: fetch the lesson data, mark completed ids from localStorage,
// render rows with a toggle button, handle filters and toggles,
// persist changes, and show the progress summary.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Lesson tracker</h2>
  <p id="status">Loading…</p>
  <div class="toolbar">
    <button id="filter-all" type="button">All</button>
    <button id="filter-open" type="button">Open</button>
  </div>
  <ul id="tracker"></ul>
  <p id="progress">0 of 0 complete</p>
</section>`,
      css: `${jsBase}

.toolbar {
  display: flex;
  gap: 8px;
}

#tracker {
  margin: 14px 0;
  padding: 0;
  list-style: none;
}

#tracker li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  margin-bottom: 8px;
  border-radius: 10px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  font-size: 14px;
}

.task--done {
  color: #757682;
  text-decoration: line-through;
}

.toggle {
  padding: 4px 10px;
  font-size: 12px;
}

#progress {
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  color: #757682;
}`,
      js: `const STORAGE_KEY = "codecraft.tracker";
const status = document.querySelector("#status");
const list = document.querySelector("#tracker");
const progress = document.querySelector("#progress");
let lessons = [];
let filter = "all";

function readDoneIds() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
  } catch (error) {
    return [];
  }
}

function writeDoneIds() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lessons.filter((lesson) => lesson.done).map((lesson) => lesson.id)));
}

function render() {
  const visible = lessons.filter((lesson) => filter === "all" || !lesson.done);
  list.replaceChildren(
    ...visible.map((lesson) => {
      const row = document.createElement("li");
      row.dataset.id = String(lesson.id);
      row.className = lesson.done ? "task task--done" : "task";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "toggle";
      button.textContent = lesson.done ? "Undo" : "Done";
      row.append(lesson.title, " ", button);
      return row;
    })
  );

  const doneCount = lessons.filter((lesson) => lesson.done).length;
  progress.textContent = \`\${doneCount} of \${lessons.length} complete\`;
}

async function start() {
  const response = await fetch("https://api.codecraft.dev/lessons");
  if (!response.ok) throw new Error("Could not load lessons");
  const data = await response.json();
  const doneIds = readDoneIds();
  lessons = data.map((lesson) => ({ ...lesson, done: doneIds.includes(lesson.id) }));
  status.textContent = "Tracker ready";
  writeDoneIds();
  render();
}

list.addEventListener("click", (event) => {
  const button = event.target.closest(".toggle");
  if (!button) return;
  const row = button.closest("li");
  const lesson = lessons.find((item) => String(item.id) === row.dataset.id);
  if (!lesson) return;
  lesson.done = !lesson.done;
  writeDoneIds();
  render();
});

document.querySelector("#filter-all").addEventListener("click", () => {
  filter = "all";
  render();
});

document.querySelector("#filter-open").addEventListener("click", () => {
  filter = "open";
  render();
});

start();
`,
    },
    assertions: [
      test("load", "The tracker loads from the fetch fixture", (ctx) =>
        ctx.text("#status") === "Tracker ready",
      ),
      test("rows", "All lessons render as rows", (ctx) =>
        ctx.count("#tracker li") === 4 && ctx.text("#tracker li") === "HTML Foundations Done",
      ),
      test("progress", "Progress starts at zero", (ctx) => ctx.text("#progress") === "0 of 4 complete"),
      test("toggle", "Toggling the first lesson updates progress and storage", (ctx) => {
        ctx.click("#tracker li:first-child .toggle");
        return (
          ctx.text("#progress") === "1 of 4 complete" &&
          ctx.storage["codecraft.tracker"] === "[1]"
        );
      }),
      test("filter", "The open filter hides completed lessons", (ctx) =>
        ctx.click("#filter-open") && ctx.count("#tracker li") === 3,
      ),
    ],
  },
];
