import { test } from "../lib/test-utils";
import type { Challenge } from "../lib/types";

export const formsChallenges: Challenge[] = [
    {
      id: "html-forms-1",
      title: "Audio, Video & Iframe Embeds",
      objective:
        "Media on the web has to be operable and understandable without sight. Give the video controls and captions, give the audio controls and fallback content, and title every iframe so assistive tech can announce it.",
      bullets: [
        "`<video>` exposes `controls` and an MP4 `<source>`",
        "A `<track kind=\"captions\">` provides English captions",
        "`<audio>` exposes `controls` plus fallback text",
        "`<iframe>` has a descriptive `title` and `loading=\"lazy\"`",
      ],
      syntax: [
        { code: '<video controls><source src="clip.mp4" type="video/mp4" /></video>', kind: "Media", description: "The browser supplies a play/pause UI." },
        { code: '<track kind="captions" srclang="en" src="captions.vtt" />', kind: "Captions", description: "Timed text for viewers who cannot hear the audio." },
        { code: '<iframe title="Map of the studio" src="…" loading="lazy"></iframe>', kind: "Embed", description: "A titled, deferred embedded document." },
      ],
      starter: {
        html: `<section class="media-lab">
  <h2>Release notes: v2.0</h2>
  <p>Watch the two-minute walkthrough, then listen to the changelog.</p>

  <video src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4">
    <p>Your browser cannot play this video.</p>
  </video>

  <audio src="https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3"></audio>

  <iframe src="about:blank" width="560" height="140"></iframe>
</section>`,
        css: `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

h2 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #233A87;
}

.media-lab {
  display: grid;
  gap: 20px;
  max-width: 620px;
}

video,
iframe {
  width: 100%;
  border-radius: 12px;
  background-color: #0F172A;
}

audio {
  width: 100%;
}`,
      },
      solution: {
        html: `<section class="media-lab">
  <h2>Release notes: v2.0</h2>
  <p>Watch the two-minute walkthrough, then listen to the changelog.</p>

  <figure>
    <video controls preload="metadata" width="560" height="315">
      <source src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4" type="video/mp4" />
      <track kind="captions" srclang="en" label="English" src="data:text/vtt;charset=utf-8,WEBVTT" default />
      <p>Your browser cannot play this video. <a href="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4">Download the MP4</a> instead.</p>
    </video>
    <figcaption>Two minutes on the new form components.</figcaption>
  </figure>

  <audio controls preload="none">
    <source src="https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3" type="audio/mpeg" />
    <p>Your browser cannot play this audio. <a href="https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3">Download the MP3</a> instead.</p>
  </audio>

  <iframe
    title="CodeCraft release notes demo"
    srcdoc="<p style='font-family: Inter, sans-serif; padding: 16px; margin: 0; color: #233A87;'>Embedded demo placeholder</p>"
    loading="lazy"
    width="560"
    height="140"
  ></iframe>
</section>`,
        css: `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

h2 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #233A87;
}

.media-lab {
  display: grid;
  gap: 20px;
  max-width: 620px;
}

figure {
  margin: 0;
}

video,
iframe {
  width: 100%;
  border-radius: 12px;
  background-color: #0F172A;
}

audio {
  width: 100%;
}

figcaption {
  margin-top: 8px;
  font-size: 12px;
  color: #757682;
}`,
      },
      assertions: [
        test("video-controls", "Video exposes playback controls", (ctx) => {
          const video = ctx.query("video");
          return !!video && video.hasAttribute("controls");
        }),
        test("video-source", "Video declares an MP4 source", (ctx) => {
          const source = ctx.query("video source[type='video/mp4']");
          return !!source && (source.getAttribute("src") ?? "").trim().length > 0;
        }),
        test("captions", "A captions track is attached", (ctx) => {
          const track = ctx.query("video track[kind='captions']");
          return !!track && (track.getAttribute("srclang") ?? "").trim().length === 2;
        }),
        test("audio-controls", "Audio exposes controls and fallback text", (ctx) => {
          const audio = ctx.query("audio[controls]");
          return !!audio && (audio.textContent ?? "").trim().length > 10;
        }),
        test("iframe-title", "Iframe is titled and lazily loaded", (ctx) => {
          const frame = ctx.query("iframe");
          return (
            !!frame &&
            (frame.getAttribute("title") ?? "").trim().length >= 8 &&
            frame.getAttribute("loading") === "lazy"
          );
        }),
      ],
    },
    {
      id: "html-forms-2",
      title: "Tables",
      objective:
        "Tabular data needs a caption and header cells that describe their own scope, so a screen reader can read a value together with its row and column. Build the study log as a real table, not a grid of divs.",
      bullets: [
        "`<table>` opens with a non-empty `<caption>`",
        "Header row lives in `<thead>` with `th scope=\"col\"`",
        "Data rows live in `<tbody>` and open with `th scope=\"row\"`",
        "`<tfoot>` summarises the total minutes",
      ],
      syntax: [
        { code: "<caption>Week 1 totals</caption>", kind: "Caption", description: "Names the table for every reader." },
        { code: '<th scope="col">Minutes</th>', kind: "Header", description: "Declares the column each cell belongs to." },
        { code: "<thead> <tbody> <tfoot>", kind: "Sections", description: "Separates header, data, and summary rows." },
      ],
      starter: {
        html: `<h2>Study log</h2>
<table>
  <tr>
    <td>Day</td>
    <td>Topic</td>
    <td>Minutes</td>
  </tr>
  <tr>
    <td>Monday</td>
    <td>HTML tables</td>
    <td>45</td>
  </tr>
  <tr>
    <td>Tuesday</td>
    <td>Form labels</td>
    <td>50</td>
  </tr>
</table>`,
        css: `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

h2 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #233A87;
}

table {
  width: 100%;
  max-width: 520px;
  border-collapse: collapse;
  font-size: 14px;
}

td {
  padding: 10px 12px;
  border-bottom: 1px solid #E5E0ED;
  text-align: left;
}`,
      },
      solution: {
        html: `<h2>Study log</h2>
<table>
  <caption>Week 1 — HTML fundamentals</caption>
  <thead>
    <tr>
      <th scope="col">Day</th>
      <th scope="col">Topic</th>
      <th scope="col">Minutes</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Monday</th>
      <td>HTML tables</td>
      <td>45</td>
    </tr>
    <tr>
      <th scope="row">Tuesday</th>
      <td>Form labels</td>
      <td>50</td>
    </tr>
    <tr>
      <th scope="row">Wednesday</th>
      <td>Input validation</td>
      <td>55</td>
    </tr>
  </tbody>
  <tfoot>
    <tr>
      <th scope="row">Total</th>
      <td>Three sessions</td>
      <td>150</td>
    </tr>
  </tfoot>
</table>`,
        css: `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

h2 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #233A87;
}

table {
  width: 100%;
  max-width: 520px;
  border-collapse: collapse;
  font-size: 14px;
}

caption {
  padding-bottom: 10px;
  text-align: left;
  font-size: 12px;
  color: #757682;
}

th,
td {
  padding: 10px 12px;
  border-bottom: 1px solid #E5E0ED;
  text-align: left;
}

thead th {
  background-color: #EDE8F5;
  color: #233A87;
}

tbody th {
  font-weight: 600;
  color: #385BAC;
}

tfoot th,
tfoot td {
  background-color: #F7F1FE;
  font-weight: 700;
}`,
      },
      assertions: [
        test("caption", "Table is captioned", (ctx) => {
          const caption = ctx.query("table caption");
          return !!caption && (caption.textContent ?? "").trim().length >= 8;
        }),
        test("column-headers", "Header row declares three column scopes", (ctx) => {
          return ctx.count("thead tr") === 1 && ctx.count("thead th[scope='col']") === 3;
        }),
        test("body-rows", "Body holds at least three data rows", (ctx) => ctx.count("tbody tr") >= 3),
        test("row-headers", "Every body row opens with a row header", (ctx) => {
          const rows = Array.from(ctx.doc.querySelectorAll("tbody tr"));
          return rows.length > 0 && rows.every((row) => !!row.querySelector("th[scope='row']"));
        }),
        test("summary", "Footer row summarises the total", (ctx) => {
          const foot = ctx.query("tfoot");
          return !!foot && /total/i.test(foot.textContent ?? "");
        }),
      ],
    },
    {
      id: "html-forms-3",
      title: "Forms: Structure & Labels",
      objective:
        "A form is only usable if every control announces what it collects. Group related fields in a `fieldset` with a `legend`, and associate each label with its input through `for` and `id` instead of relying on placeholder text.",
      bullets: [
        "`<form>` uses `method=\"post\"` and a real `action`",
        "Two `<fieldset>` groups, each opened by a `<legend>`",
        "Every `label` has a `for` that resolves to a control `id`",
        "Every text input has an explicitly associated label",
      ],
      syntax: [
        { code: '<label for="email">Email</label>', kind: "Label", description: "Clicking the label focuses the input with that id." },
        { code: "<fieldset><legend>Your details</legend>…</fieldset>", kind: "Group", description: "Names a related set of controls." },
        { code: '<form action="/subscribe" method="post">', kind: "Form", description: "Where and how the data is submitted." },
      ],
      starter: {
        html: `<form class="signup" action="/subscribe" method="post">
  <h2>Join the study group</h2>

  <p>Your details</p>
  <span>Full name</span>
  <input name="name" type="text" placeholder="Ada Lovelace" />
  <span>Email address</span>
  <input name="email" type="email" placeholder="ada@example.com" />

  <p>Study preferences</p>
  <span>Display name</span>
  <input name="display" type="text" placeholder="ada" />
  <span>Time zone</span>
  <input name="timezone" type="text" placeholder="GMT+1" />

  <button type="submit">Join the group</button>
</form>`,
        css: `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

h2 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #233A87;
}

.signup {
  display: grid;
  gap: 12px;
  max-width: 420px;
  padding: 24px;
  border-radius: 16px;
  background-color: #FFFFFF;
  box-shadow: 0 4px 20px -2px rgba(61, 82, 160, 0.12);
}

input {
  padding: 10px 12px;
  border: 1px solid #D8D3E2;
  border-radius: 8px;
  font-family: inherit;
  font-size: 14px;
}

button {
  padding: 10px 18px;
  border: none;
  border-radius: 8px;
  background-color: #3D52A0;
  color: #FFFFFF;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
}`,
      },
      solution: {
        html: `<form class="signup" action="/subscribe" method="post">
  <h2>Join the study group</h2>

  <fieldset>
    <legend>Your details</legend>
    <label for="name">Full name</label>
    <input id="name" name="name" type="text" autocomplete="name" placeholder="Ada Lovelace" />
    <label for="email">Email address</label>
    <input id="email" name="email" type="email" autocomplete="email" placeholder="ada@example.com" />
  </fieldset>

  <fieldset>
    <legend>Study preferences</legend>
    <label for="display">Display name</label>
    <input id="display" name="display" type="text" placeholder="ada" />
    <label for="timezone">Time zone</label>
    <input id="timezone" name="timezone" type="text" placeholder="GMT+1" />
  </fieldset>

  <button type="submit">Join the group</button>
</form>`,
        css: `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

h2 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #233A87;
}

.signup {
  display: grid;
  gap: 12px;
  max-width: 420px;
  padding: 24px;
  border-radius: 16px;
  background-color: #FFFFFF;
  box-shadow: 0 4px 20px -2px rgba(61, 82, 160, 0.12);
}

fieldset {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 16px;
  border: 1px solid #E5E0ED;
  border-radius: 12px;
}

legend {
  padding: 0 6px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 13px;
  font-weight: 700;
  color: #3D52A0;
}

label {
  font-size: 13px;
  font-weight: 600;
  color: #444651;
}

input {
  padding: 10px 12px;
  border: 1px solid #D8D3E2;
  border-radius: 8px;
  font-family: inherit;
  font-size: 14px;
}

input:focus-visible {
  outline: 2px solid #7091E6;
  outline-offset: 2px;
}

button {
  padding: 10px 18px;
  border: none;
  border-radius: 8px;
  background-color: #3D52A0;
  color: #FFFFFF;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
}`,
      },
      assertions: [
        test("form", "A POST form targets an endpoint", (ctx) => {
          const form = ctx.query("form[method='post']");
          return !!form && (form.getAttribute("action") ?? "").trim().length > 0;
        }),
        test("fieldsets", "Two fieldsets are named by legends", (ctx) => {
          const sets = Array.from(ctx.doc.querySelectorAll("fieldset"));
          return (
            sets.length >= 2 &&
            sets.every((set) => (set.querySelector("legend")?.textContent ?? "").trim().length >= 3)
          );
        }),
        test("label-targets", "Every label points at a real control", (ctx) => {
          const labels = Array.from(ctx.doc.querySelectorAll("form label[for]"));
          return (
            labels.length >= 4 &&
            labels.every((label) => {
              const id = (label.getAttribute("for") ?? "").trim();
              return id.length > 0 && !!ctx.doc.getElementById(id);
            })
          );
        }),
        test("controls-labelled", "Every text input has an explicit label", (ctx) => {
          const controls = Array.from(ctx.doc.querySelectorAll("form input:not([type='submit'])"));
          return (
            controls.length >= 4 &&
            controls.every((control) => {
              const id = (control.getAttribute("id") ?? "").trim();
              return id.length > 0 && !!ctx.doc.querySelector(`label[for="${id}"]`);
            })
          );
        }),
        test("submit", "Form ends with a submit button", (ctx) => !!ctx.query("form button[type='submit']")),
      ],
    },
    {
      id: "html-forms-4",
      title: "Input Types & Validation",
      objective:
        "The right input type gives mobile keyboards, native validation, and screen-reader hints for free. Pick `email`, `password`, and `number`, then describe the rules with `required`, `minlength`, `min`, `max`, and `pattern` instead of JavaScript.",
      bullets: [
        "Email input uses `type=\"email\"` and `required`",
        "Password requires at least 8 characters via `minlength`",
        "Weekly hours uses `type=\"number\"` with `min` and `max`",
        "Display name is constrained by `pattern` and `required`",
        "The form keeps native validation enabled",
      ],
      syntax: [
        { code: '<input type="email" required />', kind: "Type", description: "Validates the address format before submit." },
        { code: '<input type="number" min="1" max="12" />', kind: "Range", description: "Rejects values outside the bounds." },
        { code: '<input pattern="[a-z0-9_]{3,16}" />', kind: "Pattern", description: "An anchored regular expression the value must match." },
        { code: '<input minlength="8" />', kind: "Length", description: "Enforces a minimum number of characters." },
      ],
      starter: {
        html: `<form class="account" action="/account" method="post">
  <h2>Create your account</h2>

  <label for="email">Email address</label>
  <input id="email" name="email" type="text" />

  <label for="password">Password</label>
  <input id="password" name="password" type="text" />

  <label for="handle">Display name</label>
  <input id="handle" name="handle" type="text" />

  <label for="hours">Weekly study hours</label>
  <input id="hours" name="hours" type="text" />

  <button type="submit">Create account</button>
</form>`,
        css: `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

h2 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #233A87;
}

.account {
  display: grid;
  gap: 10px;
  max-width: 420px;
  padding: 24px;
  border-radius: 16px;
  background-color: #FFFFFF;
  box-shadow: 0 4px 20px -2px rgba(61, 82, 160, 0.12);
}

label {
  font-size: 13px;
  font-weight: 600;
  color: #444651;
}

input {
  padding: 10px 12px;
  border: 1px solid #D8D3E2;
  border-radius: 8px;
  font-family: inherit;
  font-size: 14px;
}

button {
  margin-top: 6px;
  padding: 10px 18px;
  border: none;
  border-radius: 8px;
  background-color: #3D52A0;
  color: #FFFFFF;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
}`,
      },
      solution: {
        html: `<form class="account" action="/account" method="post">
  <h2>Create your account</h2>

  <label for="email">Email address</label>
  <input id="email" name="email" type="email" autocomplete="email" required />

  <label for="password">Password</label>
  <input id="password" name="password" type="password" minlength="8" autocomplete="new-password" required />

  <label for="handle">Display name</label>
  <input id="handle" name="handle" type="text" pattern="[a-z0-9_]{3,16}" title="3–16 lowercase letters, numbers or underscores" required />

  <label for="hours">Weekly study hours</label>
  <input id="hours" name="hours" type="number" min="1" max="12" step="1" required />

  <button type="submit">Create account</button>
</form>`,
        css: `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

h2 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #233A87;
}

.account {
  display: grid;
  gap: 10px;
  max-width: 420px;
  padding: 24px;
  border-radius: 16px;
  background-color: #FFFFFF;
  box-shadow: 0 4px 20px -2px rgba(61, 82, 160, 0.12);
}

label {
  font-size: 13px;
  font-weight: 600;
  color: #444651;
}

input {
  padding: 10px 12px;
  border: 1px solid #D8D3E2;
  border-radius: 8px;
  font-family: inherit;
  font-size: 14px;
}

input:focus-visible {
  outline: 2px solid #7091E6;
  outline-offset: 2px;
}

input:invalid:not(:placeholder-shown) {
  border-color: #B3261E;
}

button {
  margin-top: 6px;
  padding: 10px 18px;
  border: none;
  border-radius: 8px;
  background-color: #3D52A0;
  color: #FFFFFF;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
}`,
      },
      assertions: [
        test("email", "Email field uses type=email and is required", (ctx) => {
          const input = ctx.query("input[type='email']");
          return !!input && input.hasAttribute("required");
        }),
        test("password", "Password enforces a minimum length", (ctx) => {
          const input = ctx.query("input[type='password']");
          return !!input && Number(input.getAttribute("minlength")) >= 8 && input.hasAttribute("required");
        }),
        test("number-range", "Weekly hours is a bounded number field", (ctx) => {
          const input = ctx.query("input[type='number']");
          if (!input) return false;
          const min = Number(input.getAttribute("min"));
          const max = Number(input.getAttribute("max"));
          return Number.isFinite(min) && Number.isFinite(max) && max > min && input.hasAttribute("required");
        }),
        test("pattern", "Display name is constrained by a pattern", (ctx) => {
          const input = ctx.query("input[pattern]");
          return (
            !!input &&
            (input.getAttribute("pattern") ?? "").trim().length >= 4 &&
            input.hasAttribute("required")
          );
        }),
        test("native-validation", "Form keeps native validation enabled", (ctx) => {
          const form = ctx.query("form");
          return !!form && !form.hasAttribute("novalidate") && !!ctx.query("form button[type='submit']");
        }),
      ],
    },
    {
      id: "html-forms-5",
      title: "Select, Textarea & Fieldset",
      objective:
        "Some answers need more than one line, and some come from a fixed list. Group related radio buttons in a `fieldset`, label the `select` and `textarea` explicitly, and set sensible defaults so the form is usable before anyone types.",
      bullets: [
        "Session length is a `fieldset` of three named radio buttons",
        "The `select` is labelled and offers three options, one selected",
        "The `textarea` is labelled, `rows=\"4\"`, and capped with `maxlength`",
        "Exactly one radio option is checked by default",
        "A submit button saves the preferences",
      ],
      syntax: [
        { code: '<select id="track" name="track">…</select>', kind: "Select", description: "A menu of preset choices." },
        { code: '<textarea id="notes" rows="4" maxlength="240"></textarea>', kind: "Textarea", description: "Multi-line input with a visible size and a limit." },
        { code: '<fieldset><legend>Session length</legend>…</fieldset>', kind: "Group", description: "Names one decision shared by several controls." },
        { code: '<option value="50" selected>50 minutes</option>', kind: "Default", description: "Pre-selects the sensible choice." },
      ],
      starter: {
        html: `<form class="prefs" action="/preferences" method="post">
  <h2>Study preferences</h2>

  <p>Session length</p>
  <input type="radio" name="length" value="25" checked />
  <input type="radio" name="length" value="50" />
  <input type="radio" name="length" value="90" />

  <p>Preferred track</p>
  <select name="track">
    <option>HTML &amp; CSS</option>
    <option>JavaScript</option>
  </select>

  <textarea name="notes" placeholder="What should we cover?"></textarea>

  <button type="submit">Save preferences</button>
</form>`,
        css: `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

h2 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #233A87;
}

.prefs {
  display: grid;
  gap: 10px;
  max-width: 440px;
  padding: 24px;
  border-radius: 16px;
  background-color: #FFFFFF;
  box-shadow: 0 4px 20px -2px rgba(61, 82, 160, 0.12);
}

select,
textarea {
  padding: 10px 12px;
  border: 1px solid #D8D3E2;
  border-radius: 8px;
  font-family: inherit;
  font-size: 14px;
}

button {
  justify-self: start;
  padding: 10px 18px;
  border: none;
  border-radius: 8px;
  background-color: #3D52A0;
  color: #FFFFFF;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
}`,
      },
      solution: {
        html: `<form class="prefs" action="/preferences" method="post">
  <h2>Study preferences</h2>

  <fieldset>
    <legend>Session length</legend>
    <label>
      <input type="radio" name="length" value="25" checked /> 25 minutes
    </label>
    <label>
      <input type="radio" name="length" value="50" /> 50 minutes
    </label>
    <label>
      <input type="radio" name="length" value="90" /> 90 minutes
    </label>
  </fieldset>

  <label for="track">Preferred track</label>
  <select id="track" name="track">
    <option value="html">HTML &amp; CSS</option>
    <option value="js" selected>JavaScript</option>
    <option value="a11y">Accessibility</option>
  </select>

  <label for="notes">What should we cover?</label>
  <textarea id="notes" name="notes" rows="4" maxlength="240" placeholder="Tell us what you want to practise…"></textarea>

  <button type="submit">Save preferences</button>
</form>`,
        css: `body {
  margin: 0;
  padding: 28px;
  font-family: 'Inter', sans-serif;
  color: #1c1a23;
}

h2 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #233A87;
}

.prefs {
  display: grid;
  gap: 10px;
  max-width: 440px;
  padding: 24px;
  border-radius: 16px;
  background-color: #FFFFFF;
  box-shadow: 0 4px 20px -2px rgba(61, 82, 160, 0.12);
}

fieldset {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 14px 16px;
  border: 1px solid #E5E0ED;
  border-radius: 12px;
}

legend {
  padding: 0 6px;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 13px;
  font-weight: 700;
  color: #3D52A0;
}

label {
  font-size: 13px;
  font-weight: 600;
  color: #444651;
}

label input {
  margin-right: 6px;
}

select,
textarea {
  padding: 10px 12px;
  border: 1px solid #D8D3E2;
  border-radius: 8px;
  font-family: inherit;
  font-size: 14px;
}

textarea {
  resize: vertical;
  line-height: 1.5;
}

select:focus-visible,
textarea:focus-visible,
input:focus-visible {
  outline: 2px solid #7091E6;
  outline-offset: 2px;
}

button {
  justify-self: start;
  padding: 10px 18px;
  border: none;
  border-radius: 8px;
  background-color: #3D52A0;
  color: #FFFFFF;
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
}`,
      },
      assertions: [
        test("select-label", "Select is labelled and offers three options", (ctx) => {
          const select = ctx.query("select");
          if (!select) return false;
          const id = (select.getAttribute("id") ?? "").trim();
          if (!id) return false;
          const label = ctx.doc.querySelector(`label[for="${id}"]`);
          return (
            !!label &&
            (label.textContent ?? "").trim().length >= 6 &&
            select.querySelectorAll("option").length >= 3
          );
        }),
        test("select-default", "One option is selected by default", (ctx) => {
          const select = ctx.query("select");
          if (!select) return false;
          const selected = select.querySelectorAll("option[selected]").length;
          return selected === 1;
        }),
        test("textarea", "Textarea is labelled, multi-line and capped", (ctx) => {
          const area = ctx.query("textarea");
          if (!area) return false;
          const id = (area.getAttribute("id") ?? "").trim();
          const rows = Number(area.getAttribute("rows"));
          const maxlength = Number(area.getAttribute("maxlength"));
          return !!id && !!ctx.doc.querySelector(`label[for="${id}"]`) && rows >= 3 && maxlength >= 100;
        }),
        test("radio-group", "Radio buttons are grouped and named", (ctx) => {
          const set = ctx.query("fieldset");
          if (!set) return false;
          const legend = (set.querySelector("legend")?.textContent ?? "").trim();
          const radios = Array.from(set.querySelectorAll("input[type='radio']"));
          const names = new Set(radios.map((radio) => radio.getAttribute("name") ?? ""));
          return (
            legend.length >= 4 &&
            radios.length >= 3 &&
            names.size === 1 &&
            !names.has("") &&
            radios.filter((radio) => radio.hasAttribute("checked")).length === 1
          );
        }),
        test("submit", "A submit button saves the preferences", (ctx) =>
          !!ctx.query("form button[type='submit']"),
        ),
      ],
    },
];
