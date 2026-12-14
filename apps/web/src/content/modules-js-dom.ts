import { test } from "../lib/test-utils";
import type { Challenge } from "../lib/types";
import { jsBase } from "./js-base";

export const jsDomChallenges: Challenge[] = [
  {
    id: "js-dom-1",
    title: "Selecting and Modifying DOM Elements",
    objective:
      "Select one element or many, then change what the page shows. Update text, attributes, data attributes, classes and one inline style without touching the markup.",
    bullets: [
      "`querySelector` returns the first match; `querySelectorAll` returns every match",
      "`textContent` changes text, while `setAttribute` changes HTML attributes",
      "`classList.add`, `remove` and `toggle` update state classes",
      "`dataset` reads and writes `data-*` attributes, and `style` sets inline CSS",
    ],
    syntax: [
      { code: 'document.querySelector("#title")', kind: "One", description: "First element matching the selector." },
      { code: 'document.querySelectorAll(".note")', kind: "Many", description: "A NodeList of every match." },
      { code: 'note.dataset.index = "1";', kind: "data-*", description: "Writes a data attribute." },
      { code: "note.classList.add(\"ready\");", kind: "Class", description: "Adds a state class." },
    ],
    starter: {
      html: `<section class="lab">
  <h2 id="title" class="title">Release notes</h2>
  <ul class="notes">
    <li class="note">Ship the CSS module</li>
    <li class="note">Ship the JavaScript module</li>
    <li class="note muted">Draft the async module</li>
  </ul>
  <p class="count">0 notes</p>
</section>`,
      css: `${jsBase}

.notes {
  margin: 14px 0;
  padding-left: 20px;
}

.note {
  padding: 4px 0;
}

.muted {
  color: #9A9AA6;
}

.ready {
  color: #18794E;
  font-weight: 600;
}

.count {
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  color: #757682;
}`,
      js: `// TODO: update the title text and data-version, index every note,
// un-mute the third note, and render the note count.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2 id="title" class="title">Release notes</h2>
  <ul class="notes">
    <li class="note">Ship the CSS module</li>
    <li class="note">Ship the JavaScript module</li>
    <li class="note muted">Draft the async module</li>
  </ul>
  <p class="count">0 notes</p>
</section>`,
      css: `${jsBase}

.notes {
  margin: 14px 0;
  padding-left: 20px;
}

.note {
  padding: 4px 0;
}

.muted {
  color: #9A9AA6;
}

.ready {
  color: #18794E;
  font-weight: 600;
}

.count {
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  color: #757682;
}`,
      js: `const title = document.querySelector("#title");
title.textContent = "Release notes — v2";
title.setAttribute("data-version", "2.0");

const notes = document.querySelectorAll(".note");
notes.forEach((note, index) => {
  note.dataset.index = String(index + 1);
});

notes[2].classList.remove("muted");
notes[2].classList.add("ready");

document.querySelector(".count").textContent = \`\${notes.length} notes\`;
document.querySelector(".notes").style.borderLeft = "3px solid #3D52A0";
`,
    },
    assertions: [
      test("text", "The heading text is replaced", (ctx) => ctx.text("#title") === "Release notes — v2"),
      test("attribute", "The data-version attribute is set", (ctx) =>
        ctx.query("#title")?.getAttribute("data-version") === "2.0",
      ),
      test("many", "Every note is selected", (ctx) => ctx.count(".note") === 3),
      test("classes", "The third note switches state", (ctx) => {
        const note = ctx.query(".note:nth-child(3)");
        return Boolean(note?.classList.contains("ready")) && !note?.classList.contains("muted");
      }),
      test("count", "The note count is rendered", (ctx) => ctx.text(".count") === "3 notes"),
      test("style", "The list receives an inline border", (ctx) => ctx.style(".notes", "border-left-width") === "3px"),
    ],
  },
  {
    id: "js-events-1",
    title: "Events and Event Listeners",
    objective:
      "React to the user. Attach click and input listeners, read values from the event target, and keep the interface in sync without reloading the page.",
    bullets: [
      "`addEventListener(\"click\", handler)` runs the handler each time the event fires",
      "The `input` event fires on every keystroke and carries the current value",
      "`event.target` is the element that triggered the event",
      "Listeners can call the same state update from several controls",
    ],
    syntax: [
      { code: 'button.addEventListener("click", () => { … });', kind: "click", description: "Runs the callback on each click." },
      { code: 'input.addEventListener("input", (event) => …);', kind: "input", description: "Fires as the value changes." },
      { code: "event.target.value", kind: "Read", description: "The current value of the control." },
      { code: "String(likes)", kind: "Render", description: "Converts a number for textContent." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Event lab</h2>
  <button id="like" type="button">Like</button>
  <p>Likes: <strong id="likes">0</strong></p>
  <input id="name" type="text" placeholder="Type your name" />
  <p id="greeting">Hello, guest</p>
  <button id="reset" type="button">Reset</button>
</section>`,
      css: `${jsBase}

#name {
  display: block;
  margin: 12px 0;
}

#greeting {
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
  color: #233A87;
}

#reset {
  background-color: #FFFFFF;
  border-color: #D8D2E2;
  color: #233A87;
}`,
      js: `// TODO: count likes on click, greet the typed name, and reset the counter.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Event lab</h2>
  <button id="like" type="button">Like</button>
  <p>Likes: <strong id="likes">0</strong></p>
  <input id="name" type="text" placeholder="Type your name" />
  <p id="greeting">Hello, guest</p>
  <button id="reset" type="button">Reset</button>
</section>`,
      css: `${jsBase}

#name {
  display: block;
  margin: 12px 0;
}

#greeting {
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
  color: #233A87;
}

#reset {
  background-color: #FFFFFF;
  border-color: #D8D2E2;
  color: #233A87;
}`,
      js: `let likes = 0;
const likesOut = document.querySelector("#likes");

document.querySelector("#like").addEventListener("click", () => {
  likes += 1;
  likesOut.textContent = String(likes);
});

document.querySelector("#name").addEventListener("input", (event) => {
  const value = event.target.value.trim();
  document.querySelector("#greeting").textContent = value ? \`Hello, \${value}\` : "Hello, guest";
});

document.querySelector("#reset").addEventListener("click", () => {
  likes = 0;
  likesOut.textContent = "0";
});
`,
    },
    assertions: [
      test("click", "Each click increments the counter", (ctx) =>
        ctx.click("#like") && ctx.click("#like") && ctx.click("#like") && ctx.text("#likes") === "3",
      ),
      test("input", "Typing updates the greeting", (ctx) =>
        ctx.input("#name", "Ada") && ctx.text("#greeting") === "Hello, Ada",
      ),
      test("reset", "Reset returns the counter to zero", (ctx) =>
        ctx.click("#reset") && ctx.text("#likes") === "0",
      ),
      test("empty", "Clearing the input restores the default greeting", (ctx) =>
        ctx.input("#name", "") && ctx.text("#greeting") === "Hello, guest",
      ),
    ],
  },
  {
    id: "js-forms-1",
    title: "Forms and User Input with JavaScript",
    objective:
      "Take over form submission. Stop the page reload, read values with `FormData`, validate them, and report the result in the page.",
    bullets: [
      "`event.preventDefault()` stops the browser's default submit navigation",
      "`new FormData(form)` reads every named control in the form",
      "Validate before acting and return early with a helpful message",
      "`Number(...)` converts the seats field from a string to a number",
    ],
    syntax: [
      { code: 'form.addEventListener("submit", (event) => { … });', kind: "submit", description: "Runs when the form submits." },
      { code: "event.preventDefault();", kind: "Prevent", description: "Stops the page from navigating away." },
      { code: 'const data = new FormData(form);', kind: "Read", description: "Collects the named controls." },
      { code: 'data.get("email")', kind: "Field", description: "Returns one field's value." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Workspace signup</h2>
  <form id="signup" novalidate>
    <label for="email">Email</label>
    <input id="email" name="email" type="email" />
    <label for="seats">Seats</label>
    <input id="seats" name="seats" type="number" value="1" min="1" />
    <button type="submit">Reserve</button>
  </form>
  <p id="message" role="status">No reservation yet.</p>
</section>`,
      css: `${jsBase}

form {
  display: grid;
  gap: 6px;
  margin: 16px 0;
}

label {
  font-size: 12px;
  font-weight: 600;
  color: #757682;
}

button {
  justify-self: start;
  margin-top: 6px;
}

#message {
  padding: 10px 12px;
  border-radius: 10px;
  background-color: #EDE8F5;
  font-size: 13px;
  color: #233A87;
}`,
      js: `// TODO: handle submit, prevent the default, read FormData, validate email and
// seats, then write a confirmation or an error into #message.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Workspace signup</h2>
  <form id="signup" novalidate>
    <label for="email">Email</label>
    <input id="email" name="email" type="email" />
    <label for="seats">Seats</label>
    <input id="seats" name="seats" type="number" value="1" min="1" />
    <button type="submit">Reserve</button>
  </form>
  <p id="message" role="status">No reservation yet.</p>
</section>`,
      css: `${jsBase}

form {
  display: grid;
  gap: 6px;
  margin: 16px 0;
}

label {
  font-size: 12px;
  font-weight: 600;
  color: #757682;
}

button {
  justify-self: start;
  margin-top: 6px;
}

#message {
  padding: 10px 12px;
  border-radius: 10px;
  background-color: #EDE8F5;
  font-size: 13px;
  color: #233A87;
}`,
      js: `const form = document.querySelector("#signup");
const message = document.querySelector("#message");

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const data = new FormData(form);
  const email = String(data.get("email") ?? "").trim();
  const seats = Number(data.get("seats"));

  if (!email.includes("@")) {
    message.textContent = "Enter a valid email address.";
    return;
  }

  if (!Number.isFinite(seats) || seats < 1) {
    message.textContent = "Reserve at least one seat.";
    return;
  }

  message.textContent = \`Reserved \${seats} seat(s) for \${email}\`;
});
`,
    },
    assertions: [
      test("success", "A valid reservation is confirmed", (ctx) =>
        ctx.input("#email", "ada@codecraft.dev") &&
        ctx.input("#seats", "2") &&
        ctx.submit("#signup") &&
        ctx.text("#message") === "Reserved 2 seat(s) for ada@codecraft.dev",
      ),
      test("email", "An invalid email is rejected", (ctx) =>
        ctx.input("#email", "ada") && ctx.submit("#signup") &&
        ctx.text("#message") === "Enter a valid email address.",
      ),
      test("seats", "Zero seats are rejected", (ctx) =>
        ctx.input("#email", "ada@codecraft.dev") &&
        ctx.input("#seats", "0") &&
        ctx.submit("#signup") &&
        ctx.text("#message") === "Reserve at least one seat.",
      ),
      test("again", "A second valid reservation works", (ctx) =>
        ctx.input("#email", "team@codecraft.dev") &&
        ctx.input("#seats", "3") &&
        ctx.submit("#signup") &&
        ctx.text("#message") === "Reserved 3 seat(s) for team@codecraft.dev",
      ),
    ],
  },
  {
    id: "js-render-1",
    title: "Creating and Updating Elements Dynamically",
    objective:
      "Build the interface from data. Create elements with `createElement`, configure them, replace a container's children, and re-render when a control asks for a filtered view.",
    bullets: [
      "`document.createElement(\"li\")` builds a detached element",
      "Set `className`, `dataset` and `textContent` before inserting it",
      "`replaceChildren(...nodes)` swaps the whole list in one call",
      "Re-rendering from the data keeps the DOM and state in agreement",
    ],
    syntax: [
      { code: 'const row = document.createElement("li");', kind: "Create", description: "Builds an element not yet in the page." },
      { code: "row.className = `item item--${level}`;", kind: "Configure", description: "Sets classes from data." },
      { code: "list.replaceChildren(...rows);", kind: "Replace", description: "Swaps every child at once." },
      { code: "list.append(title, button)", kind: "Append", description: "Adds several nodes in order." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Dynamic render</h2>
  <ul id="list"></ul>
  <div id="controls"></div>
  <p id="count">0 items</p>
</section>`,
      css: `${jsBase}

#list {
  margin: 16px 0;
  padding: 0;
  list-style: none;
}

.item {
  padding: 9px 12px;
  margin-bottom: 8px;
  border-radius: 10px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  font-size: 14px;
}

.item--beginner {
  border-color: #9ED9B8;
}

.item--intermediate {
  border-color: #B7B0F5;
}

#count {
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  color: #757682;
}`,
      js: `const modules = [
  { title: "HTML", level: "beginner" },
  { title: "CSS", level: "intermediate" },
  { title: "JavaScript", level: "beginner" },
];

// TODO: render the list from the data, show the count, then add a button that
// re-renders only the beginner modules.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Dynamic render</h2>
  <ul id="list"></ul>
  <div id="controls"></div>
  <p id="count">0 items</p>
</section>`,
      css: `${jsBase}

#list {
  margin: 16px 0;
  padding: 0;
  list-style: none;
}

.item {
  padding: 9px 12px;
  margin-bottom: 8px;
  border-radius: 10px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  font-size: 14px;
}

.item--beginner {
  border-color: #9ED9B8;
}

.item--intermediate {
  border-color: #B7B0F5;
}

#count {
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  color: #757682;
}`,
      js: `const modules = [
  { title: "HTML", level: "beginner" },
  { title: "CSS", level: "intermediate" },
  { title: "JavaScript", level: "beginner" },
];

const list = document.querySelector("#list");

function render(items) {
  list.replaceChildren(
    ...items.map((item) => {
      const row = document.createElement("li");
      row.className = \`item item--\${item.level}\`;
      row.dataset.title = item.title;
      row.textContent = item.title;
      return row;
    })
  );
  document.querySelector("#count").textContent = \`\${items.length} items\`;
}

render(modules);

const button = document.createElement("button");
button.type = "button";
button.textContent = "Show only beginner";
button.addEventListener("click", () => {
  render(modules.filter((item) => item.level === "beginner"));
});
document.querySelector("#controls").append(button);
`,
    },
    assertions: [
      test("rows", "The list is built from data", (ctx) =>
        ctx.count("#list li") === 3 && ctx.text("#list li") === "HTML",
      ),
      test("classes", "Each row gets a level class", (ctx) =>
        Boolean(ctx.query("#list li:nth-child(2)")?.classList.contains("item--intermediate")),
      ),
      test("count", "The count matches the data", (ctx) => ctx.text("#count") === "3 items"),
      test("button", "A control button is created", (ctx) =>
        ctx.text("#controls button") === "Show only beginner",
      ),
      test("filter", "The button re-renders a filtered view", (ctx) =>
        ctx.click("#controls button") &&
        ctx.count("#list li") === 2 &&
        ctx.text("#count") === "2 items",
      ),
    ],
  },
  {
    id: "js-app-1",
    title: "Building an Interactive Application",
    objective:
      "Combine state, rendering and events into one small application. Keep the tasks in an array, render from that array, and let clicks and submits update it.",
    bullets: [
      "State is the data that drives the screen: keep it in one array",
      "Every change calls `render()`, so the DOM never drifts from the data",
      "Event delegation on the list handles toggles for every generated row",
      "Guard empty submissions before mutating state",
    ],
    syntax: [
      { code: "const tasks = [];", kind: "State", description: "The single source of truth." },
      { code: "tasks.push({ id, title, done: false });", kind: "Add", description: "Mutate state, then re-render." },
      { code: "event.target.closest(\".toggle\")", kind: "Delegate", description: "Finds the button for any row." },
      { code: "tasks.filter((task) => !task.done)", kind: "Derive", description: "Computes the visible count." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Focus list</h2>
  <form id="add-form">
    <input id="new-task" name="task" type="text" placeholder="New task" />
    <button type="submit">Add</button>
  </form>
  <ul id="tasks"></ul>
  <p>Open: <strong id="open-count">0</strong></p>
  <button id="clear" type="button">Clear done</button>
</section>`,
      css: `${jsBase}

form {
  display: flex;
  gap: 8px;
  margin: 14px 0;
}

#new-task {
  flex: 1;
}

#tasks {
  margin: 14px 0;
  padding: 0;
  list-style: none;
}

.task {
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

#clear {
  margin-top: 6px;
  background-color: #FFFFFF;
  border-color: #D8D2E2;
  color: #233A87;
}`,
      js: `const tasks = [];

// TODO: render tasks, add on submit, toggle on row click, and clear done tasks.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Focus list</h2>
  <form id="add-form">
    <input id="new-task" name="task" type="text" placeholder="New task" />
    <button type="submit">Add</button>
  </form>
  <ul id="tasks"></ul>
  <p>Open: <strong id="open-count">0</strong></p>
  <button id="clear" type="button">Clear done</button>
</section>`,
      css: `${jsBase}

form {
  display: flex;
  gap: 8px;
  margin: 14px 0;
}

#new-task {
  flex: 1;
}

#tasks {
  margin: 14px 0;
  padding: 0;
  list-style: none;
}

.task {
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

#clear {
  margin-top: 6px;
  background-color: #FFFFFF;
  border-color: #D8D2E2;
  color: #233A87;
}`,
      js: `const tasks = [];
const list = document.querySelector("#tasks");
const form = document.querySelector("#add-form");
const input = document.querySelector("#new-task");

function render() {
  list.replaceChildren(
    ...tasks.map((task) => {
      const row = document.createElement("li");
      row.dataset.id = String(task.id);
      row.className = task.done ? "task task--done" : "task";

      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "toggle";
      toggle.textContent = task.done ? "Undo" : "Done";

      row.append(\`\${task.title} \`, toggle);
      return row;
    })
  );

  document.querySelector("#open-count").textContent = String(tasks.filter((task) => !task.done).length);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = input.value.trim();
  if (!title) return;
  tasks.push({ id: tasks.length + 1, title, done: false });
  input.value = "";
  render();
});

list.addEventListener("click", (event) => {
  const button = event.target.closest(".toggle");
  if (!button) return;
  const row = button.closest("li");
  const task = tasks.find((item) => String(item.id) === row.dataset.id);
  if (!task) return;
  task.done = !task.done;
  render();
});

document.querySelector("#clear").addEventListener("click", () => {
  for (let index = tasks.length - 1; index >= 0; index -= 1) {
    if (tasks[index].done) tasks.splice(index, 1);
  }
  render();
});

render();
`,
    },
    assertions: [
      test("empty", "The list starts empty", (ctx) =>
        ctx.count("#tasks li") === 0 && ctx.text("#open-count") === "0",
      ),
      test("add", "Submitting adds a task", (ctx) =>
        ctx.input("#new-task", "Write docs") &&
        ctx.submit("#add-form") &&
        ctx.count("#tasks li") === 1 &&
        ctx.text("#open-count") === "1",
      ),
      test("toggle", "Clicking a row's button marks it done", (ctx) =>
        ctx.click("#tasks .toggle") &&
        Boolean(ctx.query("#tasks li")?.classList.contains("task--done")) &&
        ctx.text("#open-count") === "0",
      ),
      test("clear", "Clear removes done tasks only", (ctx) =>
        ctx.input("#new-task", "Ship build") &&
        ctx.submit("#add-form") &&
        ctx.count("#tasks li") === 2 &&
        ctx.click("#clear") &&
        ctx.count("#tasks li") === 1 &&
        ctx.text("#tasks li").includes("Ship build"),
      ),
      test("toggle-again", "The remaining task can be completed", (ctx) =>
        ctx.click("#tasks .toggle") &&
        ctx.text("#open-count") === "0" &&
        Boolean(ctx.query("#tasks li")?.classList.contains("task--done")),
      ),
    ],
  },
];
