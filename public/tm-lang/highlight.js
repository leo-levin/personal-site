// tm-lang syntax highlighter, shared by the playground and the docs page.
// tmHighlight(text) returns HTML with <span class="kw|state|var|svar|sym|dir|punct|acc|rej|comment|ph">.
// States are light blue, with any $variable inside them (carry_$b) a darker
// blue (svar); a $variable on its own (var) is teal, and symbols are gold.
(function () {
  const KEYWORDS = new Set(["TM", "FOR", "IN", "ALPHABET", "IMPORT", "AS", "QUERY", "ACCEPT", "REJECT"]);
  const ALPHABETS = new Set(["ANY", "ALPHA", "ALNUM"]); // built in; colored as symbols
  const DIRS = new Set(["<", "|", ">"]);
  // placeholders like <state> come first so their < > aren't read as directions
  const TOKEN = /\/\/[^\n]*|<[a-z]+>|\s+|->|[{}\[\],:<>|]|[^\s{}\[\],:<>|]+/g;

  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const span = (cls, t) => `<span class="${cls}">${esc(t)}</span>`;
  // a word, with any $variables inside it (carry_$b) colored separately
  const word = (cls, t) =>
    t.split(/(\$[^_\s]+)/).map((part, i) =>
      i % 2 ? span("svar", part) : part && (cls ? span(cls, part) : esc(part))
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

    // names defined with ALPHABET, colored as symbols where they're used
    const alphabets = new Set(sig.map((_, k) => at(k)).filter((_, k) => at(k - 1) === "ALPHABET"));

    let inList = false; // inside a [0, 1] list
    sig.forEach((i, k) => {
      const t = toks[i];
      const prev = at(k - 1);
      if (cls[i] === "ph") return;
      if (t === "[") inList = true;
      if (t === "]") inList = false;
      if (KEYWORDS.has(t)) cls[i] = "kw";
      else if (ALPHABETS.has(t)) cls[i] = "sym";
      else if (DIRS.has(t)) cls[i] = "dir";
      else if (t === "->" || /^[{}\[\],:]$/.test(t)) cls[i] = "punct";
      else if (t === "=" && at(k - 2) === "ALPHABET") cls[i] = "punct";
      else if (t[0] === "$") cls[i] = "var";
      else if (prev === "ALPHABET" || prev === "IN") cls[i] = "sym";
      else if (!inList && at(k + 1) === ":" && alphabets.has(t)) cls[i] = "sym";
      // tape symbols: read (before ':'), write (after ':'), and [0, 1] lists
      else if (inList || at(k + 1) === ":" || prev === ":") cls[i] = "sym";
      else if (t[0] === "+") cls[i] = "acc";
      else if (t[0] === "-") cls[i] = "rej";
      // machine names (after TM / IMPORT) stay plain; other words are states
      else if (prev !== "TM" && prev !== "IMPORT" && t !== "...") cls[i] = "state";
    });

    return toks.map((t, i) => (!cls[i] || cls[i] === "state" ? word(cls[i], t) : span(cls[i], t))).join("");
  }

  window.tmHighlight = highlight;
})();
