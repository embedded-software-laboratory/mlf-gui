import * as React from 'react';

import { cn } from '@/lib/utils';
import { useField } from 'formik';

export interface TextareaProps
	extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
	({ className, ...props }, ref) => {
		return (
			<textarea
				className={cn(
					'border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex min-h-[80px] w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
					className,
				)}
				ref={ref}
				{...props}
			/>
		);
	},
);
Textarea.displayName = 'Textarea';

type NonNullables = 'name';
type FormTextareaProps = Required<Pick<TextareaProps, NonNullables>> &
	Omit<TextareaProps, NonNullables>;

const FormTextarea = React.forwardRef<HTMLTextAreaElement, FormTextareaProps>(
	(props, ref) => {
		const [field, meta] = useField(props);

		return (
			<div className="flex flex-col gap-1">
				<Textarea ref={ref} {...field} {...props} />
				{meta.error && (
					<p className="text-sm font-semibold text-red-600">{meta.error}</p>
				)}
			</div>
		);
	},
);
FormTextarea.displayName = 'FormTextarea';

export { Textarea, FormTextarea };
