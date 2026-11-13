import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { errorMessage } from "../api/client";
import { useDeleteSite, useSite } from "../api/hooks";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { ErrorState, Loading } from "../ui/States";

/** Settings of one site: for now, deleting it. The button wakes only when the host is typed exactly. */
export function SettingsPage() {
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
		<div className="grid max-w-[38rem] gap-6">
			<h2>Delete this site</h2>
			<p>
				Deleting {host} removes its crawls, pages and suggestions from Margincite. It does not change your website.
				This cannot be undone.
			</p>
			<form onSubmit={submit} className="grid gap-4" noValidate>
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
					<Button type="submit" busy={remove.isPending} disabled={typed !== host}>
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
