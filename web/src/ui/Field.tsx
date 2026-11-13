import { useId } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
	label: string;
	/** Plain help shown under the label. */
	hint?: string;
	/** The reason the value was refused. Shown under the field; the typed value stays. */
	error?: ReactNode;
};

/** A labelled text field. The label is always visible and tied to the input. */
export function Field({ label, hint, error, ...input }: FieldProps) {
	const id = useId();
	const hintId = `${id}-hint`;
	const errorId = `${id}-error`;
	const described = [hint ? hintId : "", error ? errorId : ""].filter(Boolean).join(" ") || undefined;
	return (
		<div className="grid gap-2">
			<label htmlFor={id} className="font-semibold">
				{label}
			</label>
			{hint && (
				<p id={hintId} className="text-ink-soft">
					{hint}
				</p>
			)}
			<input
				{...input}
				id={id}
				className="field"
				aria-invalid={error ? true : undefined}
				aria-describedby={described}
			/>
			{error && (
				<p id={errorId} role="alert" className="notice">
					{error}
				</p>
			)}
		</div>
	);
}

type SelectFieldProps = {
	label: string;
	value: string;
	onChange: (value: string) => void;
	options: readonly { value: string; label: string }[];
};

/** A labelled choice from a short list. The label is always visible. */
export function SelectField({ label, value, onChange, options }: SelectFieldProps) {
	const id = useId();
	return (
		<div className="grid gap-2">
			<label htmlFor={id} className="font-semibold">
				{label}
			</label>
			<select id={id} className="field" value={value} onChange={(event) => onChange(event.target.value)}>
				{options.map((option) => (
					<option key={option.value} value={option.value}>
						{option.label}
					</option>
				))}
			</select>
		</div>
	);
}
