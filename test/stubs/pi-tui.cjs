// Just enough of @earendil-works/pi-tui for segments.ts to load.
module.exports = { visibleWidth: (s) => String(s).replace(/\x1b\[[0-9;]*m/g, "").length, truncateToWidth: (s) => s };
