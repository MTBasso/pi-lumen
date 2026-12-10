import { boolean, literal, setting } from "@adeildo/pi-kit";

import type { FrameStyle } from "./render/frame.ts";
import type { IconMode } from "./render/glyphs.ts";
import type { SegmentId } from "./render/segments.ts";
import { framePreview, iconsPreview, userFramePreview } from "./ui/previews.ts";
import type { SlotName } from "./ui/screen.ts";

// Only what depends on the terminal or taste is a setting: icons, line style, framed messages.

export const SECTIONS = ["Appearance"];

export type HeaderStyle = "card" | "compact" | "hairline";
export type CursorStyle = "block" | "bar" | "underline";

/** The line above the editor: how long the agent has worked, and the last call that finished. */
export const strip: readonly SegmentId[] = ["elapsed"];
/** The other side of that line, or a line of its own under it when it does not fit. */
export const stripRight: readonly SegmentId[] = ["peers"];
/** After the working spinner on the editor's top edge. */
export const topLeft: readonly SegmentId[] = ["branch", "path"];
/** How full the context is, at the right of the top hairline. */
export const topRight: readonly SegmentId[] = ["context"];
/** The bottom hairline, left: who does the work (account, model, effort), a cache warning, what other packages report. */
export const bottomLeft: readonly SegmentId[] = ["model", "effort", "cache", "statuses"];
/** The bottom hairline, right: the plan's quota, what each window spent and when it resets. */
export const bottomRight: readonly SegmentId[] = ["status:multi-account-quota", "quota"];
/** The footer row under the frame; the bottom hairline carries it now, so it is empty. */
export const below: readonly SegmentId[] = [];
export const belowRight: readonly SegmentId[] = [];

/** The docs fixture draws with the same map. */
export const SLOTS: Record<SlotName, readonly SegmentId[]> = {
	strip,
	stripRight,
	topLeft,
	topRight,
	bottomLeft,
	bottomRight,
	below,
	belowRight,
};

export const SEPARATOR = "  ";
export const cursor: CursorStyle = "bar";
export const header: HeaderStyle = "hairline";
export const pathLength = 40;
export const gaugeCells = 8;
export const labels = true;

export const icons = setting<IconMode>({
	id: "look.icons",
	default: "auto",
	decoder: literal("auto", "nerd", "unicode", "ascii"),
	ui: {
		section: "Appearance",
		label: "Icons",
		description: "Auto uses Nerd Font glyphs locally, plain Unicode over SSH.",
		preview: iconsPreview,
	},
});

export const frame = setting<FrameStyle | "off">({
	id: "look.frame.style",
	default: "line",
	decoder: literal("rounded", "square", "heavy", "line", "off"),
	project: true,
	ui: {
		section: "Appearance",
		label: "Editor frame",
		description:
			"The lines of the box around the editor. `line` keeps pi's two rules, `off` leaves the editor alone and moves what sits on its edges to the footer.",
		preview: framePreview,
	},
});

export const userFrame = setting({
	id: "look.userFrame",
	default: true,
	decoder: boolean,
	ui: {
		section: "Appearance",
		label: "Your messages",
		description:
			"Your messages in a frame like the tool calls', named you, with no blank row above and below the text. Off keeps pi's block.",
		preview: userFramePreview,
	},
});

export const timestamps = setting({
	id: "look.timestamps",
	default: true,
	decoder: boolean,
	ui: {
		section: "Appearance",
		label: "Message times",
		description:
			"The time on your messages' top edge and on the assistant's replies. The date is added for another day.",
	},
});

export const LOOK_SETTINGS = [icons, frame, userFrame, timestamps];
