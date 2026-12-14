import { test } from "../lib/test-utils";
import type { Challenge } from "../lib/types";
import { jsBase } from "./js-base";

export const jsFunctionsChallenges: Challenge[] = [
  {
    id: "js-fn-1",
    title: "Functions, Parameters and Return Values",
    objective:
      "Package logic into functions so it can be reused with different inputs. Give parameters sensible defaults and return a value instead of hard-coding the output.",
    bullets: [
      "A function receives arguments through its parameters and sends a result back with `return`",
      "A default parameter such as `currency = \"USD\"` applies when the caller omits it",
      "Returning a value lets one function feed another function's argument",
      "Keep one job per function so each piece stays easy to test",
    ],
    syntax: [
      { code: "function formatPrice(value, currency = \"USD\") { … }", kind: "Default", description: "The second argument is optional." },
      { code: "return `${currency} ${value.toFixed(2)}`;", kind: "Return", description: "Sends a string back to the caller." },
      { code: "applyDiscount(120, 25)", kind: "Call", description: "Passes arguments and receives the return value." },
      { code: "formatPrice(applyDiscount(80))", kind: "Compose", description: "Feeds one result into another call." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Price formatter</h2>
  <ul class="prices">
    <li>Discounted <strong id="price">—</strong></li>
    <li>Default discount <strong id="default">—</strong></li>
    <li>Euro quote <strong id="tax">—</strong></li>
  </ul>
</section>`,
      css: `${jsBase}

.prices {
  margin: 16px 0 0;
  padding: 14px 18px;
  border-radius: 12px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  list-style: none;
}

.prices li {
  display: flex;
  justify-content: space-between;
  padding: 6px 0;
  font-size: 14px;
}

.prices strong {
  font-family: 'JetBrains Mono', monospace;
  color: #233A87;
}`,
      js: `// TODO: write formatPrice(value, currency) and applyDiscount(price, percent).
// Then render the discounted price, a default-discount price, and a euro quote.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Price formatter</h2>
  <ul class="prices">
    <li>Discounted <strong id="price">—</strong></li>
    <li>Default discount <strong id="default">—</strong></li>
    <li>Euro quote <strong id="tax">—</strong></li>
  </ul>
</section>`,
      css: `${jsBase}

.prices {
  margin: 16px 0 0;
  padding: 14px 18px;
  border-radius: 12px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  list-style: none;
}

.prices li {
  display: flex;
  justify-content: space-between;
  padding: 6px 0;
  font-size: 14px;
}

.prices strong {
  font-family: 'JetBrains Mono', monospace;
  color: #233A87;
}`,
      js: `function formatPrice(value, currency = "USD") {
  return \`\${currency} \${value.toFixed(2)}\`;
}

function applyDiscount(price, percent = 10) {
  return price - (price * percent) / 100;
}

const finalPrice = applyDiscount(120, 25);
document.querySelector("#price").textContent = formatPrice(finalPrice);
document.querySelector("#default").textContent = formatPrice(applyDiscount(80));
document.querySelector("#tax").textContent = formatPrice(120 * 1.08, "EUR");

console.log(formatPrice(0));
`,
    },
    assertions: [
      test("discount", "The explicit discount is applied", (ctx) => ctx.text("#price") === "USD 90.00"),
      test("default", "The default parameter supplies 10%", (ctx) => ctx.text("#default") === "USD 72.00"),
      test("currency", "The currency parameter changes the prefix", (ctx) => ctx.text("#tax") === "EUR 129.60"),
      test("return", "formatPrice returns a formatted string", (ctx) => ctx.logs.includes("USD 0.00")),
    ],
  },
  {
    id: "js-scope-1",
    title: "Scope and Closures",
    objective:
      "Understand where variables live. Wrap state inside a factory function so each counter keeps a private total that no other code can reach.",
    bullets: [
      "A variable declared inside a function is local to that call",
      "A closure is a function that remembers the variables where it was created",
      "Calling a factory twice creates two independent private states",
      "Event listeners capture the closure, so clicks keep incrementing the same total",
    ],
    syntax: [
      { code: "function makeCounter(start = 0) { … }", kind: "Factory", description: "Creates a new closure per call." },
      { code: "let count = start;", kind: "Private state", description: "Only the returned function can reach it." },
      { code: "return function increment() { … };", kind: "Closure", description: "Keeps `count` alive after the call ends." },
      { code: "const counterA = makeCounter();", kind: "Instance", description: "A fresh, independent counter." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Two independent counters</h2>
  <div class="row">
    <button id="a" type="button">Counter A: <span id="a-value">0</span></button>
    <button id="b" type="button">Counter B: <span id="b-value">0</span></button>
  </div>
  <p id="message">Each counter should keep its own private total.</p>
</section>`,
      css: `${jsBase}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

#a,
#b {
  background-color: #FFFFFF;
  color: #233A87;
  border-color: #D8D2E2;
}

#a span,
#b span {
  font-family: 'JetBrains Mono', monospace;
}`,
      js: `// TODO: write makeCounter() so Counter A and Counter B keep separate totals.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Two independent counters</h2>
  <div class="row">
    <button id="a" type="button">Counter A: <span id="a-value">0</span></button>
    <button id="b" type="button">Counter B: <span id="b-value">0</span></button>
  </div>
  <p id="message">Each counter should keep its own private total.</p>
</section>`,
      css: `${jsBase}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

#a,
#b {
  background-color: #FFFFFF;
  color: #233A87;
  border-color: #D8D2E2;
}

#a span,
#b span {
  font-family: 'JetBrains Mono', monospace;
}`,
      js: `function makeCounter(start = 0) {
  let count = start;
  return function increment() {
    count += 1;
    return count;
  };
}

const counterA = makeCounter();
const counterB = makeCounter(10);

document.querySelector("#a").addEventListener("click", () => {
  document.querySelector("#a-value").textContent = String(counterA());
});

document.querySelector("#b").addEventListener("click", () => {
  document.querySelector("#b-value").textContent = String(counterB());
});
`,
    },
    assertions: [
      test("a", "Counter A increments twice", (ctx) =>
        ctx.click("#a") && ctx.click("#a") && ctx.text("#a-value") === "2",
      ),
      test("b-start", "Counter B starts from its seed", (ctx) =>
        ctx.click("#b") && ctx.text("#b-value") === "11",
      ),
      test("independent", "Counter A keeps its own total", (ctx) =>
        ctx.click("#a") && ctx.text("#a-value") === "3",
      ),
      test("b-again", "Counter B keeps its own total", (ctx) =>
        ctx.click("#b") && ctx.click("#b") && ctx.text("#b-value") === "13",
      ),
    ],
  },
  {
    id: "js-arrays-1",
    title: "Arrays and Array Methods",
    objective:
      "Transform lists of data without manual loops. Filter what matters, map it to the shape you need, reduce it to one number, and sort a copy.",
    bullets: [
      "`filter` keeps items that pass a test and returns a new array",
      "`map` converts every item into a new value",
      "`reduce` folds the array into a single result such as a sum",
      "`sort` mutates, so copy first with `[...items]` when the source order matters",
    ],
    syntax: [
      { code: "lessons.filter((lesson) => lesson.done)", kind: "filter", description: "Keeps matching items." },
      { code: "lessons.map((lesson) => lesson.title)", kind: "map", description: "Projects each item to a new value." },
      { code: "numbers.reduce((sum, n) => sum + n, 0)", kind: "reduce", description: "Accumulates a single value." },
      { code: "[...lessons].sort((a, b) => b.minutes - a.minutes)", kind: "sort", description: "Sorts a copy, not the source." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Lesson stats</h2>
  <p>Completed: <strong id="done">—</strong></p>
  <p>Remaining minutes: <strong id="remaining">—</strong></p>
  <p>Longest lesson: <strong id="longest">—</strong></p>
  <p>Total lessons: <strong id="count">—</strong></p>
  <p>First lesson: <strong id="first">—</strong></p>
</section>`,
      css: `${jsBase}

strong {
  font-family: 'JetBrains Mono', monospace;
  color: #233A87;
}`,
      js: `const lessons = [
  { title: "HTML Foundations", minutes: 12, done: true },
  { title: "CSS Layout", minutes: 20, done: true },
  { title: "JavaScript Basics", minutes: 18, done: false },
  { title: "Async Patterns", minutes: 24, done: false },
];

// TODO: filter completed titles, sum remaining minutes, sort a copy by length,
// and render the total count plus the first lesson without mutating the source.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Lesson stats</h2>
  <p>Completed: <strong id="done">—</strong></p>
  <p>Remaining minutes: <strong id="remaining">—</strong></p>
  <p>Longest lesson: <strong id="longest">—</strong></p>
  <p>Total lessons: <strong id="count">—</strong></p>
  <p>First lesson: <strong id="first">—</strong></p>
</section>`,
      css: `${jsBase}

strong {
  font-family: 'JetBrains Mono', monospace;
  color: #233A87;
}`,
      js: `const lessons = [
  { title: "HTML Foundations", minutes: 12, done: true },
  { title: "CSS Layout", minutes: 20, done: true },
  { title: "JavaScript Basics", minutes: 18, done: false },
  { title: "Async Patterns", minutes: 24, done: false },
];

const completed = lessons.filter((lesson) => lesson.done).map((lesson) => lesson.title);
document.querySelector("#done").textContent = completed.join(", ");

const remainingMinutes = lessons
  .filter((lesson) => !lesson.done)
  .reduce((sum, lesson) => sum + lesson.minutes, 0);
document.querySelector("#remaining").textContent = \`\${remainingMinutes} minutes\`;

const sorted = [...lessons].sort((a, b) => b.minutes - a.minutes).map((lesson) => lesson.title);
document.querySelector("#longest").textContent = sorted[0];

document.querySelector("#count").textContent = String(lessons.length);
document.querySelector("#first").textContent = lessons[0].title;
`,
    },
    assertions: [
      test("filter", "Completed titles are filtered and mapped", (ctx) =>
        ctx.text("#done") === "HTML Foundations, CSS Layout",
      ),
      test("reduce", "Remaining minutes are reduced", (ctx) => ctx.text("#remaining") === "42 minutes"),
      test("sort", "The longest lesson is found from a sorted copy", (ctx) =>
        ctx.text("#longest") === "Async Patterns",
      ),
      test("count", "The array length is rendered", (ctx) => ctx.text("#count") === "4"),
      test("source", "Sorting did not mutate the source array", (ctx) =>
        ctx.text("#first") === "HTML Foundations",
      ),
    ],
  },
  {
    id: "js-objects-1",
    title: "Objects and Object Methods",
    objective:
      "Model a record with key–value pairs. Give it a method that reads its own properties with `this`, mutate one field, and inspect the object with `Object.keys`, `Object.values` and `Object.entries`.",
    bullets: [
      "An object groups related values under named keys",
      "A method is a function stored on the object; `this` refers to that object",
      "`Object.keys`, `Object.values` and `Object.entries` expose its contents",
      "Nested property updates such as `learner.completed += 1` mutate the record",
    ],
    syntax: [
      { code: "const learner = { name: \"Ada\", completed: 40 };", kind: "Object", description: "Groups named values." },
      { code: "progress() { return `${this.name}`; }", kind: "Method", description: "Reads the object it belongs to." },
      { code: "Object.keys(learner)", kind: "keys", description: "Returns the property names." },
      { code: "Object.entries(learner)", kind: "entries", description: "Returns [key, value] pairs." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Learner record</h2>
  <p>Summary: <strong id="summary">—</strong></p>
  <p>Keys: <strong id="keys">—</strong></p>
  <p>Values: <strong id="values">—</strong></p>
  <p>First number entry: <strong id="entry">—</strong></p>
</section>`,
      css: `${jsBase}

strong {
  display: inline-block;
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
  color: #233A87;
}`,
      js: `// TODO: create a learner object with name, completed, plan and a progress() method.
// Increment completed, then render the method result and the Object.* inspection.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Learner record</h2>
  <p>Summary: <strong id="summary">—</strong></p>
  <p>Keys: <strong id="keys">—</strong></p>
  <p>Values: <strong id="values">—</strong></p>
  <p>First number entry: <strong id="entry">—</strong></p>
</section>`,
      css: `${jsBase}

strong {
  display: inline-block;
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
  color: #233A87;
}`,
      js: `const learner = {
  name: "Ada",
  completed: 40,
  plan: "pro",
  progress() {
    return \`\${this.name}: \${this.completed} lessons (\${this.plan})\`;
  },
};

learner.completed += 1;

document.querySelector("#summary").textContent = learner.progress();
document.querySelector("#keys").textContent = Object.keys(learner).join(", ");
document.querySelector("#values").textContent = Object.values(learner)
  .filter((value) => typeof value !== "function")
  .join(" | ");

const entries = Object.entries(learner).filter(([, value]) => typeof value === "number");
document.querySelector("#entry").textContent = \`\${entries[0][0]}=\${entries[0][1]}\`;
`,
    },
    assertions: [
      test("method", "The method reads this.name and this.plan", (ctx) =>
        ctx.text("#summary") === "Ada: 41 lessons (pro)",
      ),
      test("keys", "Object.keys lists every property", (ctx) =>
        ctx.text("#keys") === "name, completed, plan, progress",
      ),
      test("values", "Object.values skips the method", (ctx) => ctx.text("#values") === "Ada | 41 | pro"),
      test("entries", "Object.entries finds the numeric field", (ctx) => ctx.text("#entry") === "completed=41"),
    ],
  },
  {
    id: "js-syntax-1",
    title: "Destructuring, Spread and Modern Syntax",
    objective:
      "Write less ceremony around data. Destructure objects and arrays, collect the rest, merge with spread, accept variadic arguments, and guard missing values with `?.` and `??`.",
    bullets: [
      "`const { name, plan } = profile` pulls fields into local variables",
      "`...rest` collects the remaining fields; `...array` copies values",
      "A rest parameter `function total(...scores)` accepts any number of arguments",
      "`profile.settings?.theme ?? \"light\"` handles missing data without a crash",
    ],
    syntax: [
      { code: "const { name, plan, ...rest } = profile;", kind: "Destructure", description: "Splits fields and collects the rest." },
      { code: "const updated = { ...profile, streak: 8 };", kind: "Spread", description: "Copies then overrides one field." },
      { code: "function total(...scores) { … }", kind: "Rest", description: "Collects all arguments into an array." },
      { code: "profile.settings?.theme ?? \"light\"", kind: "Optional", description: "Falls back when data is missing." },
    ],
    starter: {
      html: `<section class="lab">
  <h2>Modern syntax</h2>
  <ul class="facts">
    <li>Name <strong id="name">—</strong></li>
    <li>Updated streak <strong id="streak">—</strong></li>
    <li>Rest keys <strong id="rest">—</strong></li>
    <li>Tags <strong id="tags">—</strong></li>
    <li>Total <strong id="total">—</strong></li>
    <li>Fallback <strong id="fallback">—</strong></li>
  </ul>
</section>`,
      css: `${jsBase}

.facts {
  margin: 16px 0 0;
  padding: 14px 18px;
  border-radius: 12px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  list-style: none;
}

.facts li {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 0;
  font-size: 14px;
}

.facts strong {
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
  color: #233A87;
}`,
      js: `const profile = { name: "Ada", plan: "pro", streak: 7, badges: ["HTML", "CSS"] };

// TODO: destructure the profile, copy it with spread, collect the rest keys,
// add "JS" to a copied tag list, sum variadic scores, and guard missing settings.
`,
    },
    solution: {
      html: `<section class="lab">
  <h2>Modern syntax</h2>
  <ul class="facts">
    <li>Name <strong id="name">—</strong></li>
    <li>Updated streak <strong id="streak">—</strong></li>
    <li>Rest keys <strong id="rest">—</strong></li>
    <li>Tags <strong id="tags">—</strong></li>
    <li>Total <strong id="total">—</strong></li>
    <li>Fallback <strong id="fallback">—</strong></li>
  </ul>
</section>`,
      css: `${jsBase}

.facts {
  margin: 16px 0 0;
  padding: 14px 18px;
  border-radius: 12px;
  background-color: #FFFFFF;
  border: 1px solid #E5E0ED;
  list-style: none;
}

.facts li {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 0;
  font-size: 14px;
}

.facts strong {
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
  color: #233A87;
}`,
      js: `const profile = { name: "Ada", plan: "pro", streak: 7, badges: ["HTML", "CSS"] };
const { name, plan, streak = 0, ...rest } = profile;

const updated = { ...profile, streak: streak + 1 };
const tags = [...profile.badges, "JS"];

function total(...scores) {
  return scores.reduce((sum, score) => sum + score, 0);
}

const { theme = "light" } = profile.settings ?? {};
const firstBadge = profile.badges?.[0];

document.querySelector("#name").textContent = \`\${name} (\${plan})\`;
document.querySelector("#streak").textContent = String(updated.streak);
document.querySelector("#rest").textContent = Object.keys(rest).join(", ");
document.querySelector("#tags").textContent = tags.join(" → ");
document.querySelector("#total").textContent = String(total(10, 20, 12));
document.querySelector("#fallback").textContent = \`\${theme}/\${firstBadge}\`;
`,
    },
    assertions: [
      test("destructure", "Object destructuring extracts name and plan", (ctx) => ctx.text("#name") === "Ada (pro)"),
      test("spread", "Spread copies then overrides the streak", (ctx) => ctx.text("#streak") === "8"),
      test("rest", "Rest keeps only unlisted keys", (ctx) => ctx.text("#rest") === "badges"),
      test("array-spread", "Array spread appends without mutating", (ctx) => ctx.text("#tags") === "HTML → CSS → JS"),
      test("variadic", "The rest parameter sums every score", (ctx) => ctx.text("#total") === "42"),
      test("fallback", "Optional chaining and ?? provide a fallback", (ctx) =>
        ctx.text("#fallback") === "light/HTML",
      ),
    ],
  },
];
