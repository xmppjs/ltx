import vows from "vows";
import assert from "assert";
import Parser from "../src/Parser.js";

function parseChunks(chunks) {
  const parser = new Parser();
  let result = null;
  let error = null;
  parser.on("tree", (tree) => {
    result = tree;
  });
  parser.on("error", (e) => {
    error = e;
  });
  for (const chunk of chunks) {
    parser.write(chunk);
  }
  parser.end();
  if (error) {
    throw error;
  }
  return result.toString();
}

const cases = {
  "comment terminator split between '--' and '>'": {
    chunks: ["<!-- c --", "><m/>"],
    expected: "<m/>",
  },
  "processing instruction terminator split between '?' and '>'": {
    chunks: ["<?pi ?", "><m/>"],
    expected: "<m/>",
  },
  "comment terminator split as '-' + '->'": {
    chunks: ["<r><!-- c -", "->b</r>"],
    expected: "<r>b</r>",
  },
  "comment terminator split, one character per chunk": {
    chunks: ["<!--", " c --", ">", "<m/>"],
    expected: "<m/>",
  },
  "xml declaration terminator split across chunks": {
    chunks: ["<?xml version='1.0'?", "><r>b</r>"],
    expected: "<r>b</r>",
  },
  "text after a comment is kept": {
    chunks: ["<r>a<!-- c -->b</r>"],
    expected: "<r>ab</r>",
  },
  "text after a processing instruction is kept": {
    chunks: ["<r>a<?pi ?>b</r>"],
    expected: "<r>ab</r>",
  },
  "text after a comment is kept when the next chunk starts with it": {
    chunks: ["<r><!-- c -->", "b</r>"],
    expected: "<r>b</r>",
  },
  "text after a split comment terminator is kept": {
    chunks: ["<r>a<!-- c --", ">b</r>"],
    expected: "<r>ab</r>",
  },
  "text after a split processing instruction terminator is kept": {
    chunks: ["<r>a<?pi ?", ">b</r>"],
    expected: "<r>ab</r>",
  },
  "comment without following text still parses": {
    chunks: ["<!-- c -->", "<m/>"],
    expected: "<m/>",
  },
  "'>' inside a comment does not end it": {
    chunks: ["<r><!-- a > b --", "><!-- c > d -->e</r>"],
    expected: "<r>e</r>",
  },
};

const batch = {};
for (const [name, { chunks, expected }] of Object.entries(cases)) {
  batch[name] = () => {
    assert.strictEqual(parseChunks(chunks), expected);
  };
}

vows.describe("issue #169").addBatch(batch).run();
