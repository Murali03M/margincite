import type { ReactNode } from "react";

export type Tone = "line" | "course" | "open" | "ink";

const TONE_CLASS: Record<Tone, string> = { line: "", course: "tag-course", open: "tag-open", ink: "tag-ink" };

/** A small ruled tag in one flat ink. Words carry the meaning; the ink only helps the eye. */
export function StatusTag({ tone = "line", children }: { tone?: Tone; children: ReactNode }) {
	return <span className={`tag ${TONE_CLASS[tone]}`.trim()}>{children}</span>;
}
