import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError, errorMessage } from "../api/client";
import { fetchSites, keys, useCreateSite } from "../api/hooks";
import type { Site } from "../api/types";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";

/** The host a typed address points at, for matching it against sites already added. */
function hostOf(typed: string): string | null {
	try {
		const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(typed) ? typed : `https://${typed}`;
		return new URL(withScheme).hostname.toLowerCase().replace(/^www\./, "");
	} catch {
		return null;
	}
}

/** The site the person already added, if the sites list has it. */
async function findExisting(
	client: ReturnType<typeof useQueryClient>,
	typed: string,
): Promise<Site | null> {
	const host = hostOf(typed);
	if (!host) return null;
	try {
		const sites = await client.fetchQuery({ queryKey: keys.sites, queryFn: fetchSites, staleTime: 0 });
		return sites.find((site) => site.host.toLowerCase().replace(/^www\./, "") === host) ?? null;
	} catch {
		return null;
	}
}

/** One field: the address of the site. */
export function AddSitePage() {
	const navigate = useNavigate();
	const client = useQueryClient();
	const create = useCreateSite();
	const [address, setAddress] = useState("");
	const [error, setError] = useState<ReactNode>(null);

	async function submit(event: FormEvent) {
		event.preventDefault();
		const url = address.trim();
		if (!url) {
			setError("Enter the address of your website.");
			return;
		}
		setError(null);
		try {
			const created = await create.mutateAsync({ url });
			navigate(`/sites/${created.id}`);
		} catch (caught) {
			if (caught instanceof ApiError && caught.status === 409) {
				const existing = await findExisting(client, url);
				setError(
					<>
						That site is already added.{" "}
						{existing ? (
							<Link to={`/sites/${existing.id}`}>Open {existing.host}</Link>
						) : (
							<Link to="/">See your sites</Link>
						)}
					</>,
				);
			} else {
				setError(errorMessage(caught));
			}
		}
	}

	return (
		<div className="grid max-w-[38rem] gap-6">
			<h1>Add a site</h1>
			<form onSubmit={submit} className="grid gap-4" noValidate>
				<Field
					label="Website address"
					hint="For example example.com. Margincite crawls from this address and stays on this site."
					type="text"
					inputMode="url"
					autoComplete="url"
					value={address}
					onChange={(event) => setAddress(event.target.value)}
					error={error}
				/>
				<div className="flex flex-wrap gap-3">
					<Button type="submit" busy={create.isPending}>
						{create.isPending ? "Adding…" : "Add site"}
					</Button>
					<Link to="/" className="btn btn-line">
						Cancel
					</Link>
				</div>
			</form>
		</div>
	);
}
