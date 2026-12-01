// The task tool and the message times. pi-entries.ts draws pi's own components, so those tests
// use stand-ins for its components (test/stubs/pi-coding-agent.cjs) (PI_MODULES, default the 1.7.0 release under ~/.pi).
//   node --test test/task-stamps.test.cjs
"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const path = require("node:path");
const os = require("node:os");

const modules = process.env.PI_MODULES || path.join(os.homedir(), ".pi/agent/install/releases/1.7.0/node_modules");
// pi's packages are not dependencies of this one; let them resolve from pi's install.
process.env.NODE_PATH = modules;
require("node:module")._initPaths();
const jiti = require(path.join(modules, "jiti")).createJiti(__filename, {
	alias: {
		"@earendil-works/pi-coding-agent": path.join(__dirname, "stubs/pi-coding-agent.cjs"),
		"@earendil-works/pi-tui": path.join(modules, "@earendil-works/pi-tui/dist/index.js"),
		typebox: path.join(modules, "typebox/build/index.mjs"),
	},
});
const { cleanTask, lastTask, taskTool } = jiti("../src/ui/task.ts");

test("cleanTask: one short line, or nothing", () => {
	assert.equal(cleanTask("  fixing\nthe   ring\tlayout "), "fixing the ring layout");
	assert.equal(cleanTask("   "), undefined);
	assert.equal(cleanTask(42), undefined);
	const long = cleanTask("x".repeat(200));
	assert.equal(long.length, 60);
	assert.ok(long.endsWith("…"));
});

test("lastTask: the newest set_task result on the branch", () => {
	const result = (task) => ({ type: "message", message: { role: "toolResult", toolName: "set_task", details: { task } } });
	const entries = [result("one"), { type: "message", message: { role: "user" } }, result("two"), { type: "message", message: { role: "toolResult", toolName: "bash" } }];
	assert.equal(lastTask(entries), "two");
	assert.equal(lastTask([]), undefined);
});

test("set_task reports the task and tells the host", async () => {
	let seen;
	const tool = taskTool((task) => (seen = task));
	const out = await tool.execute("id", { task: "  fixing   tests " });
	assert.equal(seen, "fixing tests");
	assert.deepEqual(out.details, { task: "fixing tests" });
	const none = await tool.execute("id", { task: "  " });
	assert.equal(seen, "fixing tests");
	assert.deepEqual(none.details, {});
});

const entries = () => jiti("../src/ui/pi-entries.ts");

test("clock: time today, date and time another day", () => {
	const { clock } = entries();
	const now = new Date(2026, 10, 30, 15, 0).getTime();
	assert.equal(clock(new Date(2026, 10, 30, 9, 5).getTime(), now), "09:05");
	assert.equal(clock(new Date(2026, 10, 28, 13, 10).getTime(), now), "Nov 28 13:10");
});

test("assistant replies get a right-aligned time in the blank row above, only when they speak", () => {
	const { framePiEntries } = entries();
	const { AssistantMessageComponent } = jiti("@earendil-works/pi-coding-agent");
	const theme = { fg: (_c, t) => t };
	framePiEntries(() => ({ theme, set: "unicode", you: false, stamps: true }));
	const at = new Date(2026, 10, 30, 13, 10).getTime();
	const say = (content) => new AssistantMessageComponent({ role: "assistant", content, timestamp: at }, false);
	const spoken = say([{ type: "text", text: "hello there" }]).render(40);
	assert.ok(spoken[0].trimEnd().endsWith("Nov 30 13:10") || spoken[0].trimEnd().endsWith("13:10"), JSON.stringify(spoken[0]));
	assert.ok(spoken.some((line) => line.includes("hello there")));
	const quiet = say([{ type: "toolCall", id: "1", name: "bash", arguments: {} }]).render(40);
	assert.ok(!quiet.some((line) => /\d\d:\d\d/.test(line)));
	framePiEntries(() => ({ theme, set: "unicode", you: false, stamps: false }));
	assert.ok(!say([{ type: "text", text: "hello there" }]).render(40).some((line) => /13:10/.test(line)));
});

test("your messages carry the time on the top edge", () => {
	const { framePiEntries } = entries();
	const { UserMessageComponent } = jiti("@earendil-works/pi-coding-agent");
	const theme = { fg: (_c, t) => t, bg: (_c, t) => t, bold: (t) => t };
	framePiEntries(() => ({ theme, set: "unicode", you: true, stamps: true }));
	const at = new Date(2026, 10, 30, 13, 10).toISOString();
	const lines = new UserMessageComponent("fix the rings", undefined, 1, [], "id", at).render(50);
	assert.ok(lines.some((line) => line.includes("you") && /13:10/.test(line)), lines.join("\n"));
});
