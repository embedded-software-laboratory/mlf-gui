import { Link as RouterLink } from '@tanstack/react-router';
import { cn } from '@/lib/utils';
import { buttonVariants } from './button';
import { VariantProps } from 'class-variance-authority';

export type LinkProps = Parameters<typeof RouterLink>[0] &
	VariantProps<typeof buttonVariants>;
function Link({ className, variant = 'link', ...props }: LinkProps) {
	return (
		<>
			<RouterLink
				className={cn(buttonVariants({ variant, className }))}
				{...props}
			/>
		</>
	);
}
Link.displayName = 'Link';

export { Link };
