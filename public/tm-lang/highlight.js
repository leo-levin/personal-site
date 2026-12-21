// tm-lang syntax highlighter, shared by the playground and the docs page.
// tmHighlight(text) returns HTML with <span class="kw|var|sym|dir|punct|acc|rej|comment|ph">.
(function () {
  const KEYWORDS = new Set(["TM", "FOR", "IN", "ANY", "ALPHA", "ALNUM", "IMPORT", "AS", "QUERY", "ACCEPT", "REJECT"]);
  const DIRS = new Set(["<", "|", ">"]);
  // placeholders like <state> come first so their < > aren't read as directions
  const TOKEN = /\/\/[^\n]*|<[a-z]+>|\s+|->|[{}\[\],:<>|]|[^\s{}\[\],:<>|]+/g;

  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const span = (cls, t) => `<span class="${cls}">${esc(t)}</span>`;
  // a word, with any $variables inside it (carry_$b) colored separately
  const word = (cls, t) =>
    t.split(/(\$[^_\s]+)/).map((part, i) =>
      i % 2 ? span("var", part) : part && (cls ? span(cls, part) : esc(part))
    ).join("");

  function highlight(text) {
    const toks = text.match(TOKEN) || [];
    const cls = toks.map(() => null);
    toks.forEach((t, i) => {
      if (t.startsWith("//")) cls[i] = "comment";
      else if (/^<[a-z]+>$/.test(t)) cls[i] = "ph";
    });
    // indexes of the code tokens, for looking at neighbours
    const sig = toks.map((t, i) => i).filter((i) => !/^\s/.test(toks[i]) && cls[i] !== "comment");
    const at = (k) => (k >= 0 && k < sig.length ? toks[sig[k]] : "");

    let inList = false; // inside a [0, 1] list
    sig.forEach((i, k) => {
      const t = toks[i];
      const prev = at(k - 1);
      if (cls[i] === "ph") return;
      if (t === "[") inList = true;
      if (t === "]") inList = false;
      if (KEYWORDS.has(t)) cls[i] = "kw";
      else if (DIRS.has(t)) cls[i] = "dir";
      else if (t === "->" || /^[{}\[\],:]$/.test(t)) cls[i] = "punct";
      else if (t[0] === "$") cls[i] = "var";
      // tape symbols: read (before ':'), write (after ':'), and [0, 1] lists
      else if (inList || at(k + 1) === ":" || prev === ":") cls[i] = "sym";
      else if (t[0] === "+") cls[i] = "acc";
      else if (t[0] === "-") cls[i] = "rej";
    });

    return toks.map((t, i) => (!cls[i] ? word(null, t) : span(cls[i], t))).join("");
  }

  window.tmHighlight = highlight;
})();
