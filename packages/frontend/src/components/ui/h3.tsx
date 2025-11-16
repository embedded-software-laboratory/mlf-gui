import { cn } from '@/lib/utils';

export type H3Props = React.ButtonHTMLAttributes<HTMLHeadingElement> & {
	as?: React.ElementType;
};
function H3({ className, as, ...props }: H3Props) {
	const Component = as || 'h3';
	return (
		<Component
			className={cn(
				'scroll-m-20 text-2xl font-semibold tracking-tight',
				className,
			)}
			{...props}
		/>
	);
}
H3.displayName = 'Heading3';
export { H3 };
