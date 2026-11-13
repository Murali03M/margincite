import { FileSearch, ListOrdered, MessageSquare, TrendingUp } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card, IconCircle } from "./primitives";
import { content } from "../content";
import { useReveal } from "../lib/reveal";

type Look = {
	icon: LucideIcon;
	decoration: "tape" | "tack";
	tone: "ink" | "accent" | "pen";
	tilt: string;
};

// One look per feature, in the same order as content.features.items.
const LOOKS: readonly Look[] = [
	{ icon: FileSearch, decoration: "tack", tone: "accent", tilt: "-rotate-1" },
	{ icon: ListOrdered, decoration: "tape", tone: "ink", tilt: "rotate-1" },
	{ icon: TrendingUp, decoration: "tape", tone: "pen", tilt: "-rotate-1" },
	{ icon: MessageSquare, decoration: "tack", tone: "accent", tilt: "rotate-1" },
];

const features = content.features;

export function Features() {
	const { ref, shown } = useReveal<HTMLDivElement>();
	return (
		<section id="features" className="px-6 py-20">
			<div ref={ref} className="mx-auto max-w-5xl">
				<div className="mb-14 text-center">
					<h2 className="text-4xl text-ink md:text-5xl">{features.heading}</h2>
					<p className="mx-auto mt-5 max-w-xl text-lg text-ink/70 md:text-xl">
						{features.intro}
					</p>
				</div>

				<div className="grid gap-9 md:grid-cols-2">
					{features.items.map((item, i) => {
						const look = LOOKS[i % LOOKS.length];
						return (
							<div
								key={item.title}
								className="transition-all duration-500"
								style={{
									opacity: shown ? 1 : 0,
									transform: shown ? "translateY(0)" : "translateY(28px)",
									transitionDelay: `${i * 70}ms`,
								}}
							>
								<Card
									decoration={look.decoration}
									postit={i % 2 === 1}
									tilt={look.tilt}
									className="h-full p-7"
								>
									<span aria-hidden>
										<IconCircle icon={look.icon} tone={look.tone} className="mb-5" />
									</span>
									<h3 className="text-2xl text-ink md:text-[1.6rem]">
										{item.title}
									</h3>
									<p className="mt-3 text-lg text-ink/75">{item.body}</p>
								</Card>
							</div>
						);
					})}
				</div>
			</div>
		</section>
	);
}
