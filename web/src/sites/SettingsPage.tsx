import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { errorMessage } from "../api/client";
import { useDeleteSite, useSite } from "../api/hooks";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { ErrorState, Loading } from "../ui/States";
import { SiteOptionsForm } from "./SiteOptionsForm";

/** Deleting a site. The button wakes only when the host is typed exactly. */
function DeleteSite() {
	const { id = "" } = useParams();
	const navigate = useNavigate();
	const site = useSite(id);
	const remove = useDeleteSite(id);
	const [typed, setTyped] = useState("");

	if (site.isPending) return <Loading label="Loading the settings…" />;
	if (site.isError) return <ErrorState message={errorMessage(site.error)} onRetry={() => void site.refetch()} />;
	const host = site.data.host;

	async function submit(event: FormEvent) {
		event.preventDefault();
		if (typed !== host) return;
		try {
			await remove.mutateAsync();
			navigate("/");
		} catch {
			// The error is shown from the mutation's state below.
		}
	}

	return (
		<div className="rounded-2xl border border-rose-200 bg-white p-6 shadow-xs grid gap-4">
				<div className="flex items-center gap-2.5 border-b border-rose-100 pb-3">
					<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
						<svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden>
							<path fillRule="evenodd" d="M8.75 1A2.75 2.75 0 0 0 6 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 1 0 .23 1.482l.149-.022.841 10.518A2.75 2.75 0 0 0 7.596 19h4.807a2.75 2.75 0 0 0 2.742-2.53l.841-10.52.149.023a.75.75 0 0 0 .23-1.482A41.03 41.03 0 0 0 14 4.193V3.75A2.75 2.75 0 0 0 11.25 1h-2.5ZM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4ZM8.58 7.72a.75.75 0 0 1 .75.75v7a.75.75 0 0 1-1.5 0v-7a.75.75 0 0 1 .75-.75Zm3.5 0a.75.75 0 0 1 .75.75v7a.75.75 0 0 1-1.5 0v-7a.75.75 0 0 1 .75-.75Z" clipRule="evenodd" />
						</svg>
					</div>
					<div>
						<h2 className="text-base font-bold text-rose-900">Delete this site</h2>
						<p className="text-xs text-rose-600 font-medium">Danger zone</p>
					</div>
				</div>
				<p className="text-sm text-slate-600 leading-relaxed">
					Deleting <strong className="font-semibold text-slate-800">{host}</strong> removes its crawls, pages and suggestions from Margincite. It does not change your website.
					This cannot be undone.
				</p>
				<form onSubmit={submit} className="grid gap-4 mt-2" noValidate>
					<Field
						label={`Type ${host} to confirm`}
						type="text"
						autoComplete="off"
						autoCapitalize="off"
						spellCheck={false}
						value={typed}
						onChange={(event) => setTyped(event.target.value)}
					/>
					<div>
						<Button
							type="submit"
							busy={remove.isPending}
							disabled={typed !== host}
							className={typed === host ? "bg-rose-600 hover:bg-rose-700 text-white" : ""}
						>
							{remove.isPending ? "Deleting…" : "Delete site"}
						</Button>
					</div>
					{remove.isError && (
						<p role="alert" className="notice">
							{errorMessage(remove.error)}
						</p>
					)}
				</form>
		</div>
	);
}

/** Settings of one site: its options, and deleting it. */
export function SettingsPage() {
	const { id = "" } = useParams();
	return (
		<div className="mx-auto grid max-w-3xl gap-6">
			<SiteOptionsForm siteId={id} />
			<DeleteSite />
		</div>
	);
}
