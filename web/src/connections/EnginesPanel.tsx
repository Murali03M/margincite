import type { Integrations } from "../api/types";
import { ENGINES } from "../ai/engines";
import { StatusTag } from "../ui/StatusTag";
import { Panel } from "./Panel";

/** Which AI engines the server has a key for, and the variable that turns off ones are missing. */
export function EnginesPanel({ server }: { server: Integrations }) {
	return (
		<Panel title="AI engines">
			<p className="text-xs text-slate-500">
				Keys live in the server's environment, never in the app. An engine without a key is simply off.
			</p>
			<ul aria-label="AI engines" className="divide-y divide-slate-100">
				{ENGINES.map((engine) => {
					const row = server.engines.find((item) => item.engine === engine.id);
					const on = row?.configured ?? false;
					return (
						<li key={engine.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
							<div className="grid gap-0.5">
								<span className="text-sm font-semibold text-slate-900">{engine.name}</span>
								{on ? (
									<span className="text-xs text-slate-500">Model {row?.model}</span>
								) : (
									<span className="text-xs text-slate-500">
										Set <code className="font-semibold">{engine.variable}</code> in <code>backend/.env</code> to turn it on.
									</span>
								)}
							</div>
							<StatusTag tone={on ? "course" : "line"}>{on ? "Set up" : "Not set up"}</StatusTag>
						</li>
					);
				})}
			</ul>
		</Panel>
	);
}
