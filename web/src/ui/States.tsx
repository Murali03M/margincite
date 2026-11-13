import type { ReactNode } from "react";
import { Button } from "./Button";

/** Shown while a request is running. Say what is loading. */
export function Loading({ label = "Loading…" }: { label?: string }) {
	return (
		<p role="status" className="py-8 text-ink-soft">
			{label}
		</p>
	);
}

/** Shown when there is nothing yet. Say what to do next, and offer the action. */
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
	return (
		<section className="grid max-w-[38rem] gap-4 border-y-2 border-ink py-8">
			<h2>{title}</h2>
			{children && <p>{children}</p>}
			{action && <div>{action}</div>}
		</section>
	);
}

/** Shown when a request failed. The message says what happened; Retry runs it again. */
export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
	return (
		<div role="alert" className="grid max-w-[38rem] justify-items-start gap-4 py-8">
			<p className="notice">{message}</p>
			<Button variant="line" onClick={onRetry}>
				Retry
			</Button>
		</div>
	);
}
