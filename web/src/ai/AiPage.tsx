import { Link, useParams } from "react-router-dom";
import { useIntegrations } from "../api/hooks";
import { Panel } from "../ui/Panel";
import { AiResults } from "./AiResults";
import { AiRunPanel } from "./AiRunPanel";
import { AiSettingsPanel } from "./AiSettingsPanel";
import { OverviewsSection } from "./OverviewsSection";
import { PromptsPanel } from "./PromptsPanel";
import { ENGINES } from "./engines";

function EnginesOff() {
	const server = useIntegrations();
	if (!server.data) return null;
	const off = ENGINES.filter((engine) => !server.data.engines.find((row) => row.engine === engine.id)?.configured);
	if (off.length === 0) return null;
	return (
		<div className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
			<p className="text-xs font-semibold text-slate-700">Not set up, so these engines are not asked:</p>
			<ul aria-label="Engines not set up" className="grid gap-1 text-xs text-slate-600">
				{off.map((engine) => (
					<li key={engine.id}>
						<span className="font-semibold">{engine.name}</span>: add a key in{" "}
						<Link to="/settings" className="font-semibold text-indigo-600">
							Settings
						</Link>
						.
					</li>
				))}
			</ul>
		</div>
	);
}

/** AI Visibility: do AI assistants mention or cite this site when asked the questions customers ask? */
export function AiPage() {
	const { id = "" } = useParams();
	return (
		<div className="grid gap-6">
			<div>
				<h2 className="text-xl font-bold text-slate-900">AI Visibility</h2>
				<p className="mt-0.5 text-xs text-slate-500">
					Margincite asks AI assistants your questions and notes whether they mention or cite your site. Up to 3 manual runs a day.
				</p>
			</div>
			<AiRunPanel siteId={id} />
			<EnginesOff />
			<Panel title="Latest results">
				<AiResults siteId={id} />
			</Panel>
			<OverviewsSection siteId={id} />
			<div className="grid gap-6 lg:grid-cols-2 lg:items-start">
				<PromptsPanel siteId={id} />
				<AiSettingsPanel siteId={id} />
			</div>
		</div>
	);
}
