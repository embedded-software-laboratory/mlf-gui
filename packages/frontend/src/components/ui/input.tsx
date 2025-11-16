import * as React from 'react';

import { cn } from '@/lib/utils';
import { useField, useFormikContext } from 'formik';
import { get } from 'radash';
import { Label } from './label';

export interface InputProps
	extends React.InputHTMLAttributes<HTMLInputElement> { }

const Input = React.forwardRef<HTMLInputElement, InputProps>(
	({ className, type, ...props }, ref) => {
		return (
			<input
				type={type}
				className={cn(
					'border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
					className,
				)}
				ref={ref}
				{...props}
			/>
		);
	},
);
Input.displayName = 'Input';

const FormInput = React.forwardRef<
	HTMLInputElement,
	InputProps & { name: string; label?: string; enabledIf?: string }
>(({ name, label, className, ...props }, ref) => {
	const [field, meta] = useField({ ...props, name });
	const { values } = useFormikContext();

	// TODO: Extract this to a hook (more generally: all `Form*` input components)
	const formDisabled = props.enabledIf
		? !get<boolean>(values, props.enabledIf)
		: false;
	const disabled = props.disabled || formDisabled;

	return (
		<div className={cn('flex flex-col gap-1', className)}>
			{label && <Label>{label}</Label>}
			<Input {...field} {...props} disabled={disabled} ref={ref} />
			{meta.error && (
				<p className="text-sm font-semibold text-red-600">{meta.error}</p>
			)}
		</div>
	);
});
FormInput.displayName = 'FormInput';

export { Input, FormInput };
