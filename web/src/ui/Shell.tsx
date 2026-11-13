import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useMe } from "../api/hooks";
import { clearToken } from "../auth/session";
import { Button } from "./Button";
import { Logo } from "./Logo";

/** The frame every signed-in screen sits in: header, then a main region. */
export function Shell({ children }: { children: ReactNode }) {
	const client = useQueryClient();
	const me = useMe();

	function signOut() {
		clearToken();
		client.clear();
	}

	return (
		<>
			<a href="#main" className="skip-link">
				Skip to the content
			</a>
			<header className="border-b-2 border-course bg-sheet">
				<div className="wrap flex min-h-[4.5rem] flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2">
					<div className="flex items-center gap-6">
						<Link to="/" aria-label="Margincite, home">
							<Logo />
						</Link>
						<nav aria-label="Main">
							<NavLink to="/" end className="nav-link label">
								Sites
							</NavLink>
						</nav>
					</div>
					<div className="flex items-center gap-4">
						{me.data && <span className="break-all text-ink-soft">{me.data.email}</span>}
						<Button variant="line" compact onClick={signOut}>
							Sign out
						</Button>
					</div>
				</div>
			</header>
			<main id="main" className="wrap py-8 sm:py-10">
				{children}
			</main>
		</>
	);
}
