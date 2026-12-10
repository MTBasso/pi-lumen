// Whether this pane is the one herdr has focused. The input box is hidden in the others: nobody
// can type there, and a column of idle boxes is noise. The rows around it (borders, strip) stay.
//
// Terminals report focus on stdin, but pi's input path never hands those reports to an extension,
// so herdr is asked instead: its event stream says when focus moved, `pane get` says where to.
import { execFile } from "node:child_process";
import { connect, type Socket } from "node:net";

import type { ExtensionContext } from "@earendil-works/pi-coding-agent";
import type { TUI } from "@earendil-works/pi-tui";

const SUBSCRIBE = `${JSON.stringify({
	id: "pi-lumen-focus",
	method: "events.subscribe",
	params: {
		subscriptions: [{ type: "pane.focused" }, { type: "tab.focused" }, { type: "workspace.focused" }],
	},
})}\n`;
const REFRESH_DELAY_MS = 40;
const RECONNECT_MS = 3000;

let focused = true;
let tracking: { tui: TUI; stop: () => void } | undefined;

/** True until herdr says otherwise: outside herdr nothing reports focus, so the input always shows. */
export function paneFocused(): boolean {
	return focused;
}

/** The `focused` flag out of `herdr pane get` output, or undefined when it is not there. */
export function parseFocused(stdout: string): boolean | undefined {
	try {
		const value: unknown = JSON.parse(stdout)?.result?.pane?.focused;
		return typeof value === "boolean" ? value : undefined;
	} catch {
		return undefined;
	}
}

/** Start following herdr's focus for this pane. Safe to call again with the same tui. */
export function trackPaneFocus(ctx: ExtensionContext, tui: TUI): void {
	const pane = process.env.HERDR_PANE_ID;
	const socketPath = process.env.HERDR_SOCKET_PATH;
	if (process.env.HERDR_ENV !== "1" || ctx.mode !== "tui" || !pane || !socketPath) return;
	if (tracking?.tui === tui) return;
	tracking?.stop();

	let stopped = false;
	let socket: Socket | undefined;
	let refreshTimer: ReturnType<typeof setTimeout> | undefined;
	let reconnectTimer: ReturnType<typeof setTimeout> | undefined;

	const refresh = (): void => {
		execFile("herdr", ["pane", "get", pane], { timeout: 5000 }, (error, stdout) => {
			if (stopped || error) return;
			const next = parseFocused(stdout);
			if (next === undefined || next === focused) return;
			focused = next;
			tui.requestRender();
		});
	};
	const scheduleRefresh = (): void => {
		if (refreshTimer) return;
		refreshTimer = setTimeout(() => {
			refreshTimer = undefined;
			refresh();
		}, REFRESH_DELAY_MS);
		refreshTimer.unref?.();
	};
	const open = (): void => {
		if (stopped) return;
		const conn = connect(socketPath);
		socket = conn;
		conn.unref();
		let buffer = "";
		let acknowledged = false;
		conn.on("connect", () => {
			conn.write(SUBSCRIBE);
			// Focus may have moved while there was no subscription.
			scheduleRefresh();
		});
		conn.on("data", (chunk) => {
			buffer += chunk.toString("utf8");
			const lines = buffer.split("\n");
			buffer = lines.pop() ?? "";
			// The first line acknowledges the subscription; every later one is a focus change.
			for (const _line of lines) {
				if (acknowledged) scheduleRefresh();
				else acknowledged = true;
			}
		});
		const retry = (): void => {
			if (stopped || reconnectTimer) return;
			reconnectTimer = setTimeout(() => {
				reconnectTimer = undefined;
				open();
			}, RECONNECT_MS);
			reconnectTimer.unref?.();
		};
		conn.on("error", retry);
		conn.on("close", retry);
	};

	open();
	refresh();
	tracking = {
		tui,
		stop: () => {
			stopped = true;
			if (refreshTimer) clearTimeout(refreshTimer);
			if (reconnectTimer) clearTimeout(reconnectTimer);
			socket?.destroy();
		},
	};
}

export function stopPaneFocus(): void {
	tracking?.stop();
	tracking = undefined;
	focused = true;
}
