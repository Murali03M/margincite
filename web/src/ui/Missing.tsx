import { Link } from "react-router-dom";
import { ApiError, errorMessage } from "../api/client";

/** A refusal from the server. A 422 on a paid source means credentials are missing, so it links to Settings. */
export function Refusal({ error }: { error: unknown }) {
	if (!error) return null;
	return (
		<p role="alert" className="notice">
			{errorMessage(error)}
			{error instanceof ApiError && error.status === 422 && (
				<>
					{" "}
					<Link to="/settings" className="font-semibold text-indigo-600">
						Settings
					</Link>
				</>
			)}
		</p>
	);
}
