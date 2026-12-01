// Just enough of pi's components for pi-entries.ts to wrap: each renders the lines pi would, and keeps the
// private fields (`timestamp`, `lastMessage`) the wrapper reads.
class Base {
	constructor() { this.cache = undefined; }
}
class AssistantMessageComponent extends Base {
	constructor(message, _hide, _theme, _label, _pad, _transformers, _id, timestamp) {
		super();
		this.lastMessage = message;
		this.timestamp = timestamp;
	}
	render(width) {
		const text = (this.lastMessage.content ?? []).filter((part) => part.type === "text").map((part) => ` ${part.text}`.padEnd(width));
		return ["", ...text];
	}
}
class UserMessageComponent extends Base {
	constructor(text, _theme, _pad, _transformers, _id, timestamp) {
		super();
		this.text = text;
		this.timestamp = timestamp;
	}
	render(width) {
		return [` ${this.text}`.padEnd(width)];
	}
}
class Plain extends Base { render() { return []; } }
module.exports = {
	AssistantMessageComponent,
	UserMessageComponent,
	BashExecutionComponent: Plain,
	BranchSummaryMessageComponent: Plain,
	CompactionSummaryMessageComponent: Plain,
	CustomMessageComponent: Plain,
	SkillInvocationMessageComponent: Plain,
};
