import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../../src/App";
import { Footer } from "../../src/components/Footer";
import { Hero } from "../../src/components/Hero";
import { Logo } from "../../src/components/Logo";
import { Nav } from "../../src/components/Nav";
import { CourseMap } from "../../src/components/CourseMap";
import { content } from "../../src/content";

it("shows the Margincite name in the logo", () => {
	render(<Logo />);
	expect(screen.getByText("Margincite")).toBeInTheDocument();
});

it("renders the nav links and call to action from content", () => {
	render(<Nav />);
	for (const link of content.nav.links) {
		expect(screen.getAllByRole("link", { name: link.label })[0]).toHaveAttribute("href", link.href);
	}
	expect(screen.getAllByRole("link", { name: "Request early access" })[0]).toHaveAttribute("href", "#early-access");
});

it("opens and closes the mobile menu", async () => {
	render(<Nav />);
	const button = screen.getByRole("button", { name: "Open menu" });
	await userEvent.click(button);
	expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
	await userEvent.click(screen.getByRole("button", { name: "Close menu" }));
	expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
});

it("renders the hero headline and both buttons", () => {
	render(<Hero />);
	expect(screen.getByRole("heading", { level: 1 }).textContent?.replace(/\s+/g, " ").trim()).toBe("Notes in the margin for your website");
	expect(screen.getByRole("link", { name: /Request early access/ })).toHaveAttribute("href", "#early-access");
	expect(screen.getByRole("link", { name: "See how it works" })).toHaveAttribute("href", "#how");
	expect(screen.getByText("Early access. Desktop app for Mac.")).toBeInTheDocument();
});

it("draws the course map with an accessible name", () => {
	render(<CourseMap viewBox="0 0 1600 900" />);
	expect(screen.getByRole("img", { name: content.hero.mapLabel })).toBeInTheDocument();
});

it("marks the three example fixes as numbered controls on the map", () => {
	const { container } = render(<CourseMap viewBox="0 0 1600 900" tags />);
	const text = container.textContent ?? "";
	for (const note of content.hero.sketchNotes) expect(text).toContain(note);
	expect(container.querySelectorAll("[data-control]")).toHaveLength(3);
});

it("explains the map with a key in the first screen", () => {
	render(<Hero />);
	for (const entry of content.hero.key) expect(screen.getByText(entry.label)).toBeInTheDocument();
	expect(screen.getByText("Example report")).toBeInTheDocument();
	expect(screen.getByText("An illustration, not a screenshot.")).toBeInTheDocument();
});

it("lists the example fixes as text outside the map image", () => {
	render(<Hero />);
	const list = screen.getByRole("list", { name: "example.com: 17 notes" });
	expect(list.querySelectorAll("li")).toHaveLength(3);
});

it("renders the footer without the removed sections", () => {
	const { container } = render(<Footer />);
	expect(screen.getByText("SEO and AI search suggestions for your website.")).toBeInTheDocument();
	expect(container.querySelector('a[href="#pricing"], a[href="#notes"]')).toBeNull();
});

it("leaves no reference text anywhere on the page", () => {
	const { container } = render(<App />);
	expect(container.textContent).not.toMatch(/scribbly|12,400|brainstorm/i);
});
