import { cn } from '@/lib/utils';

export type H1Props = React.ButtonHTMLAttributes<HTMLHeadingElement> & {
	as?: React.ElementType;
};
function H1({ className, as, ...props }: H1Props) {
	const Component = as || 'h1';
	return (
		<Component
			className={cn(
				'scroll-m-20 text-4xl font-bold tracking-tight lg:text-5xl',
				className,
			)}
			{...props}
		/>
	);
}
H1.displayName = 'Heading1';
export { H1 };
