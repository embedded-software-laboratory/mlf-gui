import { cn } from '@/lib/utils';
import { VariantProps, cva } from 'class-variance-authority';

const activityIndicatorVariants = cva('relative flex', {
	variants: {
		size: {
			default: 'size-3',
			large: 'size-5',
		},
	},
	defaultVariants: {
		size: 'default',
	},
});

export interface ActivityIndicatorProps
	extends React.HTMLAttributes<HTMLDivElement>,
		VariantProps<typeof activityIndicatorVariants> {
	inverted?: boolean;
}
const ActivityIndicator = ({
	inverted = false,
	className,
	children,
	size,
}: ActivityIndicatorProps) => (
	<div className={cn('inline-flex items-center space-x-2', className)}>
		<span className={activityIndicatorVariants({ size })}>
			<span
				className={cn(
					'animate-ping absolute inline-flex size-full rounded-full opacity-75',
					inverted ? 'bg-background' : 'bg-primary',
				)}
			/>
			<span
				className={cn(
					'relative inline-flex rounded-full size-full',
					inverted ? 'bg-background' : 'bg-primary',
				)}
			/>
		</span>
		<span>{children}</span>
	</div>
);
export { ActivityIndicator };
