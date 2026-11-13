import { Route, Routes } from "react-router-dom";
import { RequireSession } from "./auth/RequireSession";
import { Shell } from "./ui/Shell";
import { NotFound } from "./ui/NotFound";
import { AddSitePage } from "./sites/AddSitePage";
import { SitesPage } from "./sites/SitesPage";

/** Every route of the app. Add a screen by adding a <Route> here. */
export function App() {
	return (
		<RequireSession>
			<Shell>
				<Routes>
					<Route path="/" element={<SitesPage />} />
					<Route path="/sites/new" element={<AddSitePage />} />
					<Route path="*" element={<NotFound />} />
				</Routes>
			</Shell>
		</RequireSession>
	);
}
