import { CUT } from "@adeildo/pi-kit";
import { truncateToWidth, visibleWidth } from "@earendil-works/pi-tui";

export interface Piece {
	text: string;
	compact?: string | undefined;
	/**
	 * Cumulative shrink steps, applied to every piece together as the line runs
	 * out of room: `stages[0]` is stage 1, and so on. "" drops the piece; a stage
	 * left undefined keeps the previous text.
	 */
	stages?: readonly (string | undefined)[] | undefined;
	priority: number;
	/** When it is alone on the line. */
	shrink?: (width: number) => string;
}

export interface FitOptions {
	separator: string;
	regionOverhead?: number;
	ellipsis?: string;
}

interface Slot {
	region: number;
	order: number;
	piece: Piece;
	text: string;
	dropped: boolean;
}

export function fitRegions(
	regions: readonly (readonly Piece[])[],
	width: number,
	options: FitOptions,
): string[] {
	const slots: Slot[] = regions.flatMap((pieces, region) =>
		pieces.map((piece, order) => ({ region, order, piece, text: piece.text, dropped: false })),
	);
	const byPriority = slots.toSorted((a, b) => a.piece.priority - b.piece.priority);
	const measure = (): number => measureRegions(regions.length, slots, options);

	const stageCount = Math.max(0, ...slots.map((slot) => slot.piece.stages?.length ?? 0));
	for (let stage = 0; stage < stageCount; stage++) {
		if (measure() <= width) break;
		for (const slot of slots) {
			const next = slot.piece.stages?.[stage];
			if (next === undefined) continue;
			if (next === "") slot.dropped = true;
			else slot.text = next;
		}
	}

	for (const slot of byPriority) {
		if (measure() <= width) break;
		const compact = slot.piece.compact;
		if (compact !== undefined && visibleWidth(compact) < visibleWidth(slot.text)) slot.text = compact;
	}

	for (const slot of byPriority) {
		if (measure() <= width) break;
		if (slots.filter((candidate) => !candidate.dropped).length <= 1) break;
		slot.dropped = true;
	}

	const joined = join(regions.length, slots, options.separator);
	if (measure() <= width) return joined;

	const kept = slots.filter((slot) => !slot.dropped);
	const alone = regions.length === 1 ? kept[0]?.piece.shrink : undefined;
	if (kept.length === 1 && alone !== undefined) return [alone(width)];

	const overhead = options.regionOverhead ?? 0;
	return joined.map((text) =>
		text === ""
			? ""
			: truncateToWidth(text, Math.max(0, width - overhead), options.ellipsis ?? CUT),
	);
}

export function fitLine(pieces: readonly Piece[], width: number, options: FitOptions): string {
	return fitRegions([pieces], width, options)[0] ?? "";
}

function join(count: number, slots: readonly Slot[], separator: string): string[] {
	const regions: string[][] = Array.from({ length: count }, () => []);
	for (const slot of slots.toSorted((a, b) => a.order - b.order)) {
		if (!slot.dropped) regions[slot.region]?.push(slot.text);
	}
	return regions.map((texts) => texts.join(separator));
}

function measureRegions(count: number, slots: readonly Slot[], options: FitOptions): number {
	const separatorWidth = visibleWidth(options.separator);
	let total = 0;
	for (let region = 0; region < count; region++) {
		const kept = slots.filter((slot) => slot.region === region && !slot.dropped);
		if (kept.length === 0) continue;
		total += options.regionOverhead ?? 0;
		total += kept.reduce((sum, slot) => sum + visibleWidth(slot.text), 0);
		total += separatorWidth * (kept.length - 1);
	}
	return total;
}
