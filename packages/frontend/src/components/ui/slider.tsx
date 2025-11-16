import * as React from 'react';
import * as SliderPrimitive from '@radix-ui/react-slider';

import { cn } from '@/lib/utils';
import { Label } from './label';
import { useField, useFormikContext } from 'formik';
import { get } from 'radash';

type ExtraSliderProps = {
	showThumbLabels?: boolean;
};
const Slider = React.forwardRef<
	React.ElementRef<typeof SliderPrimitive.Root>,
	React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> & ExtraSliderProps
>(({ className, disabled, showThumbLabels, ...props }, ref) => (
	<SliderPrimitive.Root
		ref={ref}
		className={cn(
			'relative flex w-full touch-none select-none items-center',
			className,
		)}
		disabled={disabled}
		{...props}>
		<SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-secondary">
			<SliderPrimitive.Range
				className={cn(
					'absolute h-full bg-primary',
					disabled ? 'bg-transparent' : 'bg-primary',
				)}
			/>
		</SliderPrimitive.Track>
		{(props.value ?? props.defaultValue ?? [0]).map((_, i) => (
			<SliderPrimitive.Thumb
				// biome-ignore lint/suspicious/noArrayIndexKey: Indices never change
				key={i}
				className="block h-5 w-5 rounded-full border-2 border-primary bg-background ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 data-[disabled]:pointer-events-none data-[disabled]:opacity-50">
				{showThumbLabels && (
					<p className="flex justify-center text-sm font-medium text-muted-foreground mt-5">
						{Array.isArray(props.value) ? props.value[i] : props.value}
					</p>
				)}
			</SliderPrimitive.Thumb>
		))}
	</SliderPrimitive.Root>
));
Slider.displayName = SliderPrimitive.Root.displayName;

const FormSlider = React.forwardRef<
	React.ElementRef<typeof SliderPrimitive.Root>,
	React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> & {
		name: string;
		label?: string;
		enabledIf?: string;
	}
>(({ name, label, className, ...props }, ref) => {
	const [field, meta, helpers] = useField({ name, type: 'number' });
	const { values } = useFormikContext();

	// TODO: Extract this to a hook (more generally: all `Form*` input components)
	const formDisabled = props.enabledIf
		? !get<boolean>(values, props.enabledIf)
		: false;
	const disabled = props.disabled || formDisabled;

	return (
		<div className={cn('flex flex-col gap-1', className)}>
			{label && <Label>{label}</Label>}
			<Slider
				{...props}
				name={field.name}
				onBlur={field.onBlur}
				className="pt-2"
				value={[field.value]}
				defaultValue={[field.value]}
				onValueChange={([value]) => helpers.setValue(value)}
				disabled={disabled}
				ref={ref}
			/>
			{meta.error && (
				<p className="text-sm font-semibold text-red-600">{meta.error}</p>
			)}
		</div>
	);
});
FormSlider.displayName = 'FormSlider';

export { Slider, FormSlider };
