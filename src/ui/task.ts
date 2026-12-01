// The task at hand, in the agent's words. The agent names it with `set_task` when the work
// changes; the working line shows it in place of "thinking", and a resumed session finds it again
// in the transcript.
import type { ExtensionContext } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";

export const TASK_TOOL = "set_task";
const MAX = 60;

/** One line, no markup, short enough for the working line. Undefined when nothing is left. */
export function cleanTask(raw: unknown): string | undefined {
	if (typeof raw !== "string") return undefined;
	const line = raw.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
	if (line === "") return undefined;
	return line.length <= MAX ? line : `${line.slice(0, MAX - 1).trimEnd()}…`;
}

interface Entry {
	type?: string;
	message?: { role?: string; toolName?: string; details?: { task?: unknown } };
}

/** The last task named on the current branch, so a resumed session shows it again. */
export function lastTask(entries: readonly unknown[]): string | undefined {
	for (let at = entries.length - 1; at >= 0; at--) {
		const { type, message } = entries[at] as Entry;
		if (type !== "message" || message?.role !== "toolResult" || message.toolName !== TASK_TOOL) continue;
		const task = cleanTask(message.details?.task);
		if (task !== undefined) return task;
	}
	return undefined;
}

export function restoreTask(ctx: ExtensionContext): string | undefined {
	try {
		return lastTask(ctx.sessionManager.getBranch());
	} catch {
		return undefined;
	}
}

export const taskTool = (onTask: (task: string) => void) => ({
	name: TASK_TOOL,
	label: "Task",
	description:
		"Name the task you are working on now, in at most six words (for example \"fixing the ring layout\"). Shown to the user on the status line.",
	promptSnippet: "Name the current task for the status line",
	promptGuidelines: [
		"Use set_task at the start of each new piece of work, and again when the task changes, with a present-participle phrase of at most six words. Do not call it more than once per task or for trivial questions.",
	],
	parameters: Type.Object({
		task: Type.String({ description: "What you are doing now, at most six words" }),
	}),
	async execute(_id: string, params: { task: string }) {
		const task = cleanTask(params.task);
		if (task === undefined) return { content: [{ type: "text" as const, text: "No task given." }], details: {} };
		onTask(task);
		return { content: [{ type: "text" as const, text: `Task: ${task}` }], details: { task } };
	},
});
