import { useEffect, useRef, useState } from "react";

/** How long a started check is watched before the screen says it is still working. */
export const WATCH_LIMIT_MS = 3 * 60 * 1000;

export type CheckWatch = {
	/** True from the moment a check was accepted until its results arrive or the time limit passes. */
	watching: boolean;
	/** True when the time limit passed first. The check itself keeps running on the server. */
	timedOut: boolean;
	/** Starts watching. Pass the `checked_at` the screen shows now. */
	begin: (checkedAt: string | null | undefined) => void;
	end: () => void;
	/** The `checked_at` that was showing when watching began. */
	from: string | null;
};

/**
 * Follows a check that runs in the background. The API has no progress figure, so a check counts as
 * finished when the data's `checked_at` changes: pair this with `useWatchEnd`.
 */
export function useCheckWatch(): CheckWatch {
	const [from, setFrom] = useState<{ at: string | null } | null>(null);
	const [timedOut, setTimedOut] = useState(false);
	const watching = from !== null;

	useEffect(() => {
		if (!watching) return;
		const timer = setTimeout(() => {
			setFrom(null);
			setTimedOut(true);
		}, WATCH_LIMIT_MS);
		return () => clearTimeout(timer);
	}, [watching]);

	return {
		watching,
		timedOut,
		from: from?.at ?? null,
		begin: (checkedAt) => {
			setTimedOut(false);
			setFrom({ at: checkedAt ?? null });
		},
		end: () => setFrom(null),
	};
}

/** Ends the watch and calls `onDone` once the screen's `checked_at` differs from the one it began with. */
export function useWatchEnd(watch: CheckWatch, checkedAt: string | null | undefined, onDone: () => void) {
	const done = useRef(onDone);
	done.current = onDone;
	const { watching, from, end } = watch;
	const changed = watching && checkedAt !== undefined && checkedAt !== from;
	useEffect(() => {
		if (changed) {
			end();
			done.current();
		}
	}, [changed, end]);
}
