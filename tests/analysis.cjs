const vm = require("node:vm"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const context = {};
vm.runInNewContext(fs.readFileSync("src/wwwroot/analysis.js", "utf8"), context);
let points = [0, 1, 2, 3, 4, 50, 51, 52, 53, 54, 300].map((i) => ({
  x: 10 + i * 0.0001,
  a: 53.55,
}));
assert.equal(context.cluster(points).length, 2);
assert.equal(context.cluster(points.slice(0, 4)).length, 0);
assert.equal(context.distance(53.55, 10, points[0]), 0);
assert.equal(
  context.stats([
    { k: 1, b: 5 },
    { k: 3, b: 1 },
  ]).heavy,
  1,
);
assert.equal(context.stats([{ k: 1, b: 5 }]).foot, 1);
console.log("OK · DBSCAN, Luftlinie, Unfallschwere und Mehrfachbeteiligung");
assert.equal(context.hourly([{ h: 0 }, { h: 12 }, { h: 12 }]).max, 2);
