import { useRef, useState, type FormEvent } from "react";
import { PartyPopper, Send } from "lucide-react";
import { Button, Input, ScribbleArrow } from "./primitives";
import { content, type ErrorReason } from "../content";
import { submitEarlyAccess } from "../lib/earlyAccess";
import { radius } from "../lib/tokens";

type Status =
	| { kind: "idle" }
	| { kind: "sending" }
	| { kind: "sent" }
	| { kind: "error"; reason: ErrorReason };

type CtaProps = { endpoint?: string; fetchFn?: typeof fetch };

const cta = content.cta;

export function Cta({
	endpoint = import.meta.env.VITE_EARLY_ACCESS_ENDPOINT,
	fetchFn = fetch,
}: CtaProps) {
	const [email, setEmail] = useState("");
	const [honeypot, setHoneypot] = useState("");
	const [status, setStatus] = useState<Status>({ kind: "idle" });
	const inFlight = useRef(false);

	const onSubmit = async (event: FormEvent) => {
		event.preventDefault();
		if (inFlight.current) return;
		inFlight.current = true;
		setStatus({ kind: "sending" });
		const result = await submitEarlyAccess(
			{ email, honeypot },
			{ endpoint, fetchFn },
		);
		inFlight.current = false;
		setStatus(result.ok ? { kind: "sent" } : { kind: "error", reason: result.reason });
	};

	const sending = status.kind === "sending";

	return (
		<section id="early-access" className="px-6 py-20">
			<div
				className="relative mx-auto max-w-3xl overflow-hidden border-[3px] border-ink bg-postit px-7 py-14 text-center shadow-[var(--shadow-hard-lg)] md:px-12"
				style={{ borderRadius: radius.wobblyLg }}
			>
				<span
					className="anim-bob absolute -left-3 top-8 hidden h-12 w-12 border-2 border-ink bg-accent md:block"
					style={{
						borderRadius: radius.blob,
						["--bob-rot" as string]: "12deg",
					}}
					aria-hidden
				/>
				<span
					className="absolute -right-2 bottom-10 hidden h-10 w-10 -rotate-12 border-2 border-ink bg-pen md:block"
					style={{ borderRadius: radius.blob2 }}
					aria-hidden
				/>

				<h2 className="text-4xl text-ink md:text-5xl">{cta.heading}</h2>
				<p className="mx-auto mt-5 max-w-xl text-lg text-ink/75 md:text-xl">
					{cta.body}
				</p>

				{status.kind === "sent" ? (
					<div
						className="mx-auto mt-9 flex max-w-md items-center justify-center gap-3 border-2 border-ink bg-card px-5 py-4 text-lg text-ink shadow-[var(--shadow-hard-sm)]"
						style={{ borderRadius: radius.wobblyMd }}
						role="status"
					>
						<PartyPopper
							size={22}
							strokeWidth={2.75}
							className="text-accent"
							aria-hidden
						/>
						{cta.success}
					</div>
				) : (
					<form
						action={endpoint}
						method="post"
						onSubmit={onSubmit}
						className="mx-auto mt-9 max-w-md"
						noValidate
					>
						<div className="flex flex-col gap-3 sm:flex-row">
							<label htmlFor="cta-email" className="sr-only">
								{cta.emailLabel}
							</label>
							<Input
								id="cta-email"
								name="email"
								type="email"
								required
								autoComplete="email"
								placeholder={cta.placeholder}
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								aria-invalid={status.kind === "error"}
								aria-describedby={
									status.kind === "error" ? "cta-error" : undefined
								}
								className="flex-1"
							/>
							<Button type="submit" disabled={sending} className="shrink-0">
								{sending ? cta.sending : cta.button}
								<Send size={20} strokeWidth={2.75} aria-hidden />
							</Button>
						</div>

						{/* Honeypot: people never see or reach this field, bots fill it in. */}
						<div aria-hidden="true" className="sr-only">
							<label htmlFor="cta-company">Company</label>
							<input
								id="cta-company"
								name="company"
								type="text"
								tabIndex={-1}
								autoComplete="off"
								value={honeypot}
								onChange={(e) => setHoneypot(e.target.value)}
							/>
						</div>

						{status.kind === "error" && (
							<p
								id="cta-error"
								role="alert"
								className="mt-4 border-2 border-ink bg-card px-4 py-2 text-lg text-ink"
								style={{ borderRadius: radius.wobblyMd }}
							>
								{cta.errors[status.reason]}
							</p>
						)}
					</form>
				)}

				<p className="mt-5 text-base text-ink/70">{cta.footnote}</p>

				<ScribbleArrow className="absolute bottom-20 right-6 hidden h-16 w-24 rotate-[200deg] md:block" />
			</div>
		</section>
	);
}
