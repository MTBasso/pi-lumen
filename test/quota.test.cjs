// restyleQuota: pi-multi-account's status text redrawn compactly, as % used.
// segments.ts is TypeScript and imports pi packages, so it loads through the jiti that ships with pi, with the pi packages it imports stubbed:
//   PI_MODULES=<pi's node_modules> node --test test/quota.test.cjs   (default: the 1.7.0 release under ~/.pi)
"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const path = require("node:path");
const os = require("node:os");

const modules = process.env.PI_MODULES || path.join(os.homedir(), ".pi/agent/install/releases/1.7.0/node_modules");
const alias = {
	"@adeildo/pi-kit": path.join(__dirname, "stubs/pi-kit.cjs"),
	"@earendil-works/pi-tui": path.join(__dirname, "stubs/pi-tui.cjs"),
};
const jiti = require(path.join(modules, "jiti")).createJiti(__filename, { alias });
const { restyleQuota, accountTag } = jiti("../src/render/segments.ts");

const paint = {
	stress: (p, t) => `{${p >= 95 ? "crit" : p >= 85 ? "warn" : "ok"}:${t}}`,
	dim: (t) => t,
	muted: (t) => t,
};
const RAW = "Claude A2 | 5h 83% left/3h37m | 7d 54% left/2d21h | +3 ready";

test("shows % used, 5h reset only, no bars", () => {
	assert.equal(restyleQuota(RAW, paint), "5h {ok:17%} ↻3h37m  wk {ok:46%}");
});

test("times: false drops the reset", () => {
	assert.equal(restyleQuota(RAW, paint, { times: false }), "5h {ok:17%}  wk {ok:46%}");
});

test("bars: true brings the gauge back, filled by what was used", () => {
	assert.equal(restyleQuota(RAW, paint, { bars: true }), "5h {ok:━}───── {ok:17%} ↻3h37m  wk {ok:━━━}─── {ok:46%}");
});

test("stress follows used, not left", () => {
	assert.equal(restyleQuota("Claude A1 | 5h 4% left/10m | 7d 12% left/1d", paint), "5h {crit:96%} ↻10m  wk {warn:88%}");
});

test("anything that does not parse passes through", () => {
	assert.equal(restyleQuota("Codex ready", paint), "Codex ready");
	assert.equal(restyleQuota("Claude A2 | +3 ready", paint), "Claude A2 | +3 ready");
});

test("account: true brings the name back", () => {
	assert.equal(restyleQuota(RAW, paint, { account: true }), "A2  5h {ok:17%} ↻3h37m  wk {ok:46%}");
});

test("accountTag reads A2, and calls the unnumbered account A1", () => {
	assert.equal(accountTag(RAW), "A2");
	assert.equal(accountTag("Claude | 5h 83% left/3h37m"), "A1");
	assert.equal(accountTag("Codex ready"), undefined);
	assert.equal(accountTag(undefined), undefined);
});
