import { Logo } from "./Logo";
import { WavyDivider } from "./primitives";
import { content } from "../content";

export function Footer() {
	return (
		<footer className="px-6 pb-10 pt-8">
			<div className="mx-auto max-w-5xl">
				<WavyDivider className="mb-12 text-ink/40" />

				<div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
					<div>
						<Logo />
						<p className="mt-4 max-w-xs text-lg text-ink/70">
							{content.footer.blurb}
						</p>
					</div>

					<nav aria-label="Footer">
						<ul className="flex flex-col gap-2.5 md:flex-row md:gap-7">
							{content.footer.links.map((link) => (
								<li key={link.href}>
									<a
										href={link.href}
										className="text-lg text-ink/70 transition-colors duration-100 hover:text-ink hover:underline-wavy"
									>
										{link.label}
									</a>
								</li>
							))}
						</ul>
					</nav>
				</div>

				<p className="mt-12 border-t-2 border-dashed border-ink/40 pt-7 text-base text-ink/60">
					© {content.brand}
				</p>
			</div>
		</footer>
	);
}
