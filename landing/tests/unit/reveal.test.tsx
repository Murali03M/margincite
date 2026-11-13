import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { vi } from "vitest";
import { useReveal } from "../../src/lib/reveal";

function Probe() {
	const { ref, shown } = useReveal<HTMLDivElement>();
	return <div ref={ref} data-testid="probe" style={{ opacity: shown ? 1 : 0 }} />;
}

let intersect: ((isIntersecting: boolean) => void) | undefined;

class FakeIntersectionObserver {
	constructor(callback: IntersectionObserverCallback) {
		intersect = (isIntersecting) =>
			callback([{ isIntersecting } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
	}
	observe() {}
	unobserve() {}
	disconnect() {}
	takeRecords() {
		return [];
	}
}

function stubRectTop(top: number) {
	vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ top } as DOMRect);
}

function stubMatchMedia(matches: boolean) {
	vi.stubGlobal("matchMedia", (query: string) => ({ matches, media: query }));
}

beforeEach(() => {
	intersect = undefined;
	vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
});

it("is shown in server-rendered HTML", () => {
	expect(renderToString(<Probe />)).not.toMatch(/opacity:\s*0/);
});

it("hides an element below the fold after mount, then shows it on scroll", () => {
	stubRectTop(window.innerHeight + 200);
	render(<Probe />);
	expect(screen.getByTestId("probe")).toHaveStyle({ opacity: "0" });
	act(() => intersect?.(true));
	expect(screen.getByTestId("probe")).toHaveStyle({ opacity: "1" });
});

it("stays hidden while the element is still off screen", () => {
	stubRectTop(window.innerHeight + 200);
	render(<Probe />);
	act(() => intersect?.(false));
	expect(screen.getByTestId("probe")).toHaveStyle({ opacity: "0" });
});

it("never hides an element that is already on screen", () => {
	stubRectTop(100);
	render(<Probe />);
	expect(screen.getByTestId("probe")).toHaveStyle({ opacity: "1" });
});

it("never hides anything when reduced motion is requested", () => {
	stubMatchMedia(true);
	stubRectTop(window.innerHeight + 200);
	render(<Probe />);
	expect(screen.getByTestId("probe")).toHaveStyle({ opacity: "1" });
});

it("never hides anything when IntersectionObserver is missing", () => {
	vi.stubGlobal("IntersectionObserver", undefined);
	stubRectTop(window.innerHeight + 200);
	render(<Probe />);
	expect(screen.getByTestId("probe")).toHaveStyle({ opacity: "1" });
});
