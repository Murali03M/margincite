import { useEffect, useRef, useState } from "react";

/**
 * Scroll reveal that never hides server-rendered content.
 *
 * `shown` is true on the server and on the first browser render, so the
 * pre-built HTML is fully visible without JavaScript. After mount, only an
 * element that starts below the viewport is hidden, then shown when it
 * scrolls into view.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(
	rootMargin = "-12% 0px -10% 0px",
) {
	const ref = useRef<T | null>(null);
	const [shown, setShown] = useState(true);

	useEffect(() => {
		const el = ref.current;
		if (!el) return;
		if (typeof IntersectionObserver === "undefined") return;
		if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
		if (el.getBoundingClientRect().top <= window.innerHeight) return;

		setShown(false);
		const io = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					setShown(true);
					io.disconnect();
				}
			},
			{ rootMargin, threshold: 0.05 },
		);
		io.observe(el);
		return () => io.disconnect();
	}, [rootMargin]);

	return { ref, shown };
}
