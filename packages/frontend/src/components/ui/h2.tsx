import { cn } from '@/lib/utils';

export type H2Props = React.ButtonHTMLAttributes<HTMLHeadingElement> & {
	as?: React.ElementType;
};
function H2({ className, as, ...props }: H2Props) {
	const Component = as || 'h2';
	return (
		<Component
			className={cn(
				'scroll-m-20 border-b pb-2 text-3xl font-semibold tracking-tight first:mt-0',
				className,
			)}
			{...props}
		/>
	);
}
H2.displayName = 'Heading2';
export { H2 };
