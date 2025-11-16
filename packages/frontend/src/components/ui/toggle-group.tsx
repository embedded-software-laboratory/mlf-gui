import * as React from 'react';
import * as ToggleGroupPrimitive from '@radix-ui/react-toggle-group';
import type { VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';
import { toggleVariants } from '@/components/ui/toggle';
import { useField, useFormikContext } from 'formik';
import { Label } from './label';
import { get } from '@/lib/get';

const ToggleGroupContext = React.createContext<
	VariantProps<typeof toggleVariants>
>({
	size: 'default',
	variant: 'default',
});

const ToggleGroup = React.forwardRef<
	React.ElementRef<typeof ToggleGroupPrimitive.Root>,
	React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Root> &
		VariantProps<typeof toggleVariants>
>(({ className, variant, size, children, ...props }, ref) => (
	<ToggleGroupPrimitive.Root
		ref={ref}
		className={cn('flex items-center gap-1', className)}
		{...props}>
		<ToggleGroupContext.Provider value={{ variant, size }}>
			{children}
		</ToggleGroupContext.Provider>
	</ToggleGroupPrimitive.Root>
));
ToggleGroup.displayName = ToggleGroupPrimitive.Root.displayName;

const FormToggleGroup = React.forwardRef<
	React.ElementRef<typeof ToggleGroupPrimitive.Root>,
	React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Root> &
		VariantProps<typeof toggleVariants> & {
			name: string;
			label?: React.ReactNode;
			enabledIf?: string;
		}
>((props, ref) => {
	// @ts-ignore
	const [field, meta, helpers] = useField({ ...props, name: props.name });

	const { values } = useFormikContext();
	const formDisabled = props.enabledIf
		? !get<boolean>(values, props.enabledIf)
		: false;
	const disabled = props.disabled || formDisabled;

	return (
		<div className="flex flex-col gap-1">
			{props.label && <Label>{props.label}</Label>}
			<ToggleGroup
				value={field.value}
				onValueChange={helpers.setValue}
				onBlur={field.onBlur}
				{...props}
				ref={ref}
				disabled={disabled}
			/>
			{meta.error && (
				<p className="text-sm font-semibold text-red-600">{meta.error}</p>
			)}
		</div>
	);
});
FormToggleGroup.displayName = 'FormToggleGroup';

const ToggleGroupItem = React.forwardRef<
	React.ElementRef<typeof ToggleGroupPrimitive.Item>,
	React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Item> &
		VariantProps<typeof toggleVariants>
>(({ className, children, variant, size, ...props }, ref) => {
	const context = React.useContext(ToggleGroupContext);

	return (
		<ToggleGroupPrimitive.Item
			ref={ref}
			className={cn(
				toggleVariants({
					variant: context.variant || variant,
					size: context.size || size,
				}),
				className,
			)}
			{...props}>
			{children}
		</ToggleGroupPrimitive.Item>
	);
});
ToggleGroupItem.displayName = ToggleGroupPrimitive.Item.displayName;

export { ToggleGroup, FormToggleGroup, ToggleGroupItem };
