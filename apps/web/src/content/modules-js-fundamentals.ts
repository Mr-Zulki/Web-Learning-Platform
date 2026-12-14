import { test } from "../lib/test-utils";
import type { Challenge } from "../lib/types";
import { jsBase } from "./js-base";

export const jsFundamentalsChallenges: Challenge[] = [
  {
    id: "js-intro-1",
    title: "Introduction to JavaScript and Connecting Scripts",
    objective:
      "HTML describes the page, CSS styles it, and JavaScript makes it respond. Connect `script.js` to the document, log a message to the console, and change an element that already exists in the markup.",
    bullets: [
      "`script.js` runs after the HTML is parsed, so `document.querySelector` can find the elements",
      "`console.log()` writes a message to the browser console for debugging",
      "`textContent` replaces an element's text; `classList.add()` adds a state class",
      "The runner captures console output and any uncaught errors as assertions",
    ],
    syntax: [
      { code: 'console.log("Hello, CodeCraft!");', kind: "Console", description: "Prints a value to the developer console." },
      { code: 'document.querySelector("#status")', kind: "Select", description: "Finds the first element matching a CSS selector." },
      { code: 'status.textContent = "JavaScript is running";', kind: "Update", description: "Replaces the text inside the element." },
      { code: 'status.classList.add("ready");', kind: "Class", description: "Adds a class so CSS can style the new state." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Runtime check</h2>
  <p id="status">Waiting for JavaScript…</p>
  <p class="hint">The browser runs <code>script.js</code> after the markup is parsed.</p>
</section>`,
      css: `${jsBase}

.ready {
  color: #18794E;
  font-weight: 600;
}

.hint {
  font-size: 13px;
  color: #757682;
}`,
      js: `// TODO: log a greeting, update #status, and mark it as ready.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Runtime check</h2>
  <p id="status">Waiting for JavaScript…</p>
  <p class="hint">The browser runs <code>script.js</code> after the markup is parsed.</p>
</section>`,
      css: `${jsBase}

.ready {
  color: #18794E;
  font-weight: 600;
}

.hint {
  font-size: 13px;
  color: #757682;
}`,
      js: `console.log("Hello, CodeCraft!");

const status = document.querySelector("#status");
status.textContent = "JavaScript is running";
status.classList.add("ready");
`,
    },
    assertions: [
      test("log", "The console greeting is captured", (ctx) => ctx.logs.includes("Hello, CodeCraft!")),
      test("text", "#status shows the running message", (ctx) => ctx.text("#status") === "JavaScript is running"),
      test("class", "#status has the ready class", (ctx) =>
        Boolean(ctx.query("#status")?.classList.contains("ready")),
      ),
      test("errors", "The script runs without throwing", (ctx) => ctx.errors.length === 0),
    ],
  },
  {
    id: "js-vars-1",
    title: "Variables, Constants and Data Types",
    objective:
      "Store values in named variables, choose `const` unless a value must change, and learn how strings, numbers and booleans behave when you render them.",
    bullets: [
      "`const` declares a binding that cannot be reassigned; `let` declares one that can",
      "Strings use quotes, numbers are written without them, and booleans are `true` or `false`",
      "`typeof` reports the type of a value, which helps when debugging",
      "Template literals embed expressions inside `${…}` and always return a string",
    ],
    syntax: [
      { code: 'const course = "CodeCraft";', kind: "Constant", description: "A value that will not be reassigned." },
      { code: "let lessons = 12;", kind: "Variable", description: "A value that may change later." },
      { code: "typeof isPublished", kind: "Type check", description: "Returns a string such as \"boolean\"." },
      { code: "`${course} has ${lessons} lessons`", kind: "Template", description: "Builds a string from expressions." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Course record</h2>
  <dl class="record">
    <div><dt>Course</dt><dd id="course">—</dd></div>
    <div><dt>Lessons</dt><dd id="lessons">—</dd></div>
    <div><dt>Plan</dt><dd id="plan">—</dd></div>
    <div><dt>Summary</dt><dd id="summary">—</dd></div>
  </dl>
</section>`,
      css: `${jsBase}

.record {
  display: grid;
  gap: 10px;
  margin: 16px 0 0;
}

.record div {
  display: flex;
  justify-content: space-between;
  padding: 8px 12px;
  border-radius: 10px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
}

.record dt {
  font-size: 13px;
  color: #757682;
}

.record dd {
  margin: 0;
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
  color: #233A87;
}`,
      js: `// TODO: declare course, lessons, plan and published, then render each one.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Course record</h2>
  <dl class="record">
    <div><dt>Course</dt><dd id="course">—</dd></div>
    <div><dt>Lessons</dt><dd id="lessons">—</dd></div>
    <div><dt>Plan</dt><dd id="plan">—</dd></div>
    <div><dt>Summary</dt><dd id="summary">—</dd></div>
  </dl>
</section>`,
      css: `${jsBase}

.record {
  display: grid;
  gap: 10px;
  margin: 16px 0 0;
}

.record div {
  display: flex;
  justify-content: space-between;
  padding: 8px 12px;
  border-radius: 10px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
}

.record dt {
  font-size: 13px;
  color: #757682;
}

.record dd {
  margin: 0;
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
  color: #233A87;
}`,
      js: `const course = "CodeCraft";
let lessons = 12;
const plan = "pro";
const published = true;

document.querySelector("#course").textContent = course;
document.querySelector("#lessons").textContent = String(lessons);
document.querySelector("#plan").textContent = plan;
document.querySelector("#summary").textContent = \`\${course} has \${lessons} lessons (\${typeof published})\`;

lessons = 13;
console.log(\`\${course}: \${lessons} lessons\`);
`,
    },
    assertions: [
      test("course", "The course name is rendered", (ctx) => ctx.text("#course") === "CodeCraft"),
      test("lessons", "The lesson count is rendered as a number", (ctx) => ctx.text("#lessons") === "12"),
      test("plan", "The plan is rendered", (ctx) => ctx.text("#plan") === "pro"),
      test("summary", "The template literal reports the published type", (ctx) =>
        ctx.text("#summary") === "CodeCraft has 12 lessons (boolean)",
      ),
      test("reassign", "A let binding can change after it is rendered", (ctx) =>
        ctx.logs.includes("CodeCraft: 13 lessons"),
      ),
    ],
  },
  {
    id: "js-ops-1",
    title: "Operators and Expressions",
    objective:
      "Turn raw numbers into a readable receipt. Use arithmetic operators, operator precedence, and comparison operators to produce both numbers and booleans.",
    bullets: [
      "`*` and `/` run before `+` and `-`, so group with parentheses when the intent is unclear",
      "`**` raises a number to a power and `%` returns a remainder",
      "`toFixed(2)` formats money as a string with two decimals",
      "Comparisons such as `<=` return a boolean you can render directly",
    ],
    syntax: [
      { code: "const subtotal = price * quantity;", kind: "Multiply", description: "Calculates a line total." },
      { code: "const total = subtotal + tax;", kind: "Add", description: "Combines the subtotal with tax." },
      { code: "total.toFixed(2)", kind: "Format", description: "Returns a string with two decimals." },
      { code: "const withinBudget = total <= budget;", kind: "Compare", description: "Produces true or false." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Checkout receipt</h2>
  <ul class="receipt">
    <li>Subtotal <strong id="subtotal">—</strong></li>
    <li>Tax <strong id="tax">—</strong></li>
    <li>Total <strong id="total">—</strong></li>
    <li>Bulk exponent <strong id="bulk">—</strong></li>
    <li>Within budget <strong id="budget">—</strong></li>
  </ul>
</section>`,
      css: `${jsBase}

.receipt {
  margin: 16px 0 0;
  padding: 14px 18px;
  border-radius: 12px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  list-style: none;
}

.receipt li {
  display: flex;
  justify-content: space-between;
  padding: 6px 0;
  font-size: 14px;
}

.receipt strong {
  font-family: 'JetBrains Mono', monospace;
  color: #233A87;
}`,
      js: `const price = 12;
const quantity = 3;

// TODO: calculate the subtotal, 10% tax, total, 2 ** quantity and budget check.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Checkout receipt</h2>
  <ul class="receipt">
    <li>Subtotal <strong id="subtotal">—</strong></li>
    <li>Tax <strong id="tax">—</strong></li>
    <li>Total <strong id="total">—</strong></li>
    <li>Bulk exponent <strong id="bulk">—</strong></li>
    <li>Within budget <strong id="budget">—</strong></li>
  </ul>
</section>`,
      css: `${jsBase}

.receipt {
  margin: 16px 0 0;
  padding: 14px 18px;
  border-radius: 12px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  list-style: none;
}

.receipt li {
  display: flex;
  justify-content: space-between;
  padding: 6px 0;
  font-size: 14px;
}

.receipt strong {
  font-family: 'JetBrains Mono', monospace;
  color: #233A87;
}`,
      js: `const price = 12;
const quantity = 3;
const taxRate = 0.1;
const budget = 40;

const subtotal = price * quantity;
const tax = subtotal * taxRate;
const total = subtotal + tax;
const bulk = 2 ** quantity;
const withinBudget = total <= budget;

document.querySelector("#subtotal").textContent = "$" + subtotal.toFixed(2);
document.querySelector("#tax").textContent = "$" + tax.toFixed(2);
document.querySelector("#total").textContent = "$" + total.toFixed(2);
document.querySelector("#bulk").textContent = String(bulk);
document.querySelector("#budget").textContent = String(withinBudget);

console.log(\`Subtotal \${subtotal} + tax \${tax.toFixed(2)} = \${total.toFixed(2)}\`);
`,
    },
    assertions: [
      test("subtotal", "Subtotal multiplies price by quantity", (ctx) => ctx.text("#subtotal") === "$36.00"),
      test("tax", "Tax applies the 10% rate", (ctx) => ctx.text("#tax") === "$3.60"),
      test("total", "Total adds subtotal and tax", (ctx) => ctx.text("#total") === "$39.60"),
      test("exponent", "The exponent operator evaluates 2 ** 3", (ctx) => ctx.text("#bulk") === "8"),
      test("comparison", "The budget comparison renders a boolean", (ctx) => ctx.text("#budget") === "true"),
    ],
  },
  {
    id: "js-logic-1",
    title: "Conditions and Logical Thinking",
    objective:
      "Make decisions with `if`, `else if` and `else`, then combine conditions with `&&`, `||` and the ternary operator to express real access rules.",
    bullets: [
      "`if` checks run top to bottom, so order the strictest condition first",
      "`&&` requires both sides to be true; `||` requires only one",
      "The ternary `condition ? a : b` picks one of two values inline",
      "Small helper functions keep branching readable instead of nesting it",
    ],
    syntax: [
      { code: "if (score >= 90) return \"A\";", kind: "if", description: "Runs the block only when the test passes." },
      { code: "else if (score >= 75) return \"B\";", kind: "else if", description: "Tries the next condition when earlier ones fail." },
      { code: "member && completed >= 2", kind: "AND", description: "True only when both conditions hold." },
      { code: "canJoin ? \"granted\" : \"denied\"", kind: "Ternary", description: "Chooses one of two values." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Grade report</h2>
  <ul id="results"></ul>
  <p>Access: <strong id="access">—</strong></p>
  <p>Bonus track: <strong id="bonus">—</strong></p>
</section>`,
      css: `${jsBase}

#results {
  margin: 16px 0;
  padding: 12px 18px;
  border-radius: 12px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  list-style: none;
}

#results li {
  padding: 4px 0;
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
}`,
      js: `const scores = [91, 78, 54];

// TODO: write gradeFor(score) with if / else if / else, then render every score.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Grade report</h2>
  <ul id="results"></ul>
  <p>Access: <strong id="access">—</strong></p>
  <p>Bonus track: <strong id="bonus">—</strong></p>
</section>`,
      css: `${jsBase}

#results {
  margin: 16px 0;
  padding: 12px 18px;
  border-radius: 12px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  list-style: none;
}

#results li {
  padding: 4px 0;
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
}`,
      js: `function gradeFor(score) {
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  return "F";
}

const scores = [91, 78, 54];
const results = document.querySelector("#results");

results.innerHTML = scores.map((score) => \`<li>\${score} → \${gradeFor(score)}</li>\`).join("");

const member = true;
const completed = 2;
const canJoin = member && completed >= 2;
document.querySelector("#access").textContent = canJoin ? "granted" : "denied";
document.querySelector("#bonus").textContent = completed > 2 || member ? "yes" : "no";
`,
    },
    assertions: [
      test("rows", "Every score is listed", (ctx) => ctx.count("#results li") === 3),
      test("grades", "Bounds produce A, B and F", (ctx) =>
        Array.from(ctx.doc.querySelectorAll("#results li"))
          .map((item) => item.textContent?.trim())
          .join("|") === "91 → A|78 → B|54 → F",
      ),
      test("and", "AND requires both conditions", (ctx) => ctx.text("#access") === "granted"),
      test("or", "OR allows either condition", (ctx) => ctx.text("#bonus") === "yes"),
    ],
  },
  {
    id: "js-loops-1",
    title: "Loops and Iteration",
    objective:
      "Repeat work without copy-pasting it. Walk an array with `for…of`, accumulate with a counting `for` loop, and skip iterations with `continue`.",
    bullets: [
      "`for (const item of items)` visits each value in an array",
      "`for (let i = 0; i < n; i += 1)` gives you the index and a counter",
      "`continue` skips to the next iteration; `break` leaves the loop entirely",
      "Building DOM nodes inside a loop keeps the markup in sync with the data",
    ],
    syntax: [
      { code: "for (const name of modules) { … }", kind: "for…of", description: "Visits every array value." },
      { code: "for (let i = 1; i <= 4; i += 1) { … }", kind: "for", description: "Counts from one to four." },
      { code: "if (i % 2 === 0) continue;", kind: "continue", description: "Skips the rest of this iteration." },
      { code: "while (countdown > 0) { … }", kind: "while", description: "Repeats until the condition fails." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Loop lab</h2>
  <ul id="module-list"></ul>
  <p>Sum of 1–4: <strong id="total">—</strong></p>
  <p>Odd values: <strong id="odd">—</strong></p>
</section>`,
      css: `${jsBase}

#module-list {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin: 16px 0;
  padding: 0;
  list-style: none;
}

#module-list li {
  padding: 8px 12px;
  border-radius: 8px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  font-size: 13px;
  color: #233A87;
}`,
      js: `const modules = ["HTML", "CSS", "JavaScript", "Projects"];

// TODO: add each module as a list item, sum 1–4, and collect the odd numbers 1–6.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Loop lab</h2>
  <ul id="module-list"></ul>
  <p>Sum of 1–4: <strong id="total">—</strong></p>
  <p>Odd values: <strong id="odd">—</strong></p>
</section>`,
      css: `${jsBase}

#module-list {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin: 16px 0;
  padding: 0;
  list-style: none;
}

#module-list li {
  padding: 8px 12px;
  border-radius: 8px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  font-size: 13px;
  color: #233A87;
}`,
      js: `const modules = ["HTML", "CSS", "JavaScript", "Projects"];
const list = document.querySelector("#module-list");

for (const name of modules) {
  const item = document.createElement("li");
  item.textContent = name;
  list.appendChild(item);
}

let total = 0;
for (let i = 1; i <= 4; i += 1) {
  total += i;
}
document.querySelector("#total").textContent = String(total);

const odd = [];
for (let i = 1; i <= 6; i += 1) {
  if (i % 2 === 0) continue;
  odd.push(i);
}
document.querySelector("#odd").textContent = odd.join(", ");

let countdown = 3;
while (countdown > 0) countdown -= 1;
console.log(\`countdown finished at \${countdown}\`);
`,
    },
    assertions: [
      test("items", "Each module becomes a list item", (ctx) =>
        ctx.count("#module-list li") === 4 && ctx.text("#module-list li") === "HTML",
      ),
      test("sum", "The counting loop sums 1 to 4", (ctx) => ctx.text("#total") === "10"),
      test("continue", "continue keeps only odd values", (ctx) => ctx.text("#odd") === "1, 3, 5"),
      test("while", "The while loop finishes at zero", (ctx) => ctx.logs.includes("countdown finished at 0")),
    ],
  },
];
