import * as React from 'react';
import * as SwitchPrimitives from '@radix-ui/react-switch';

import { useField, useFormikContext } from 'formik';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';
import { Label } from './label';
import { get } from 'radash';

const Switch = React.forwardRef<
	React.ElementRef<typeof SwitchPrimitives.Root>,
	React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
	<SwitchPrimitives.Root
		className={cn(
			'focus-visible:ring-ring focus-visible:ring-offset-background data-[state=checked]:bg-primary data-[state=unchecked]:bg-input peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
			className,
		)}
		{...props}
		ref={ref}>
		<SwitchPrimitives.Thumb
			className={cn(
				'bg-background pointer-events-none block h-5 w-5 rounded-full shadow-lg ring-0 transition-transform data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0',
			)}
		/>
	</SwitchPrimitives.Root>
));
Switch.displayName = SwitchPrimitives.Root.displayName;

const FormSwitch = React.forwardRef<
	React.ElementRef<typeof SwitchPrimitives.Root>,
	React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root> & {
		name: string;
		tooltip?: React.ReactNode;
		label?: React.ReactNode;
		enabledIf?: string;
	}
>(({ name, tooltip, label, ...props }, ref) => {
	const [field, _, helpers] = useField({ name, type: 'checkbox' });
	const Wrapper = React.useMemo(() => makeTooltipWrapper(tooltip), [tooltip]);

	const { values } = useFormikContext();
	const formDisabled = props.enabledIf
		? !get<boolean>(values, props.enabledIf)
		: false;
	const disabled = props.disabled || formDisabled;

	return (
		<Wrapper>
			<MaybeLabel label={label}>
				<Switch
					ref={ref}
					{...field}
					{...props}
					onCheckedChange={helpers.setValue}
					disabled={disabled}
				/>
			</MaybeLabel>
		</Wrapper>
	);
});
FormSwitch.displayName = 'FormSwitch';

function MaybeLabel({
	label,
	children,
}: { label?: React.ReactNode; children: React.ReactNode }) {
	if (!label) return <>{children}</>;

	return (
		<>
			<Label className="flex justify-between items-center space-x-2">
				{label}
				{children}
			</Label>
		</>
	);
}

function makeTooltipWrapper(tooltip: React.ReactNode) {
	return function TooltipWrapper({ children }: { children: React.ReactNode }) {
		if (!tooltip) return <>{children}</>;

		return (
			<Tooltip>
				<TooltipTrigger>{children}</TooltipTrigger>
				<TooltipContent>{tooltip}</TooltipContent>
			</Tooltip>
		);
	};
}

export { Switch, FormSwitch };
