import { cn } from '@/lib/utils';

export type ParagraphProps = React.ButtonHTMLAttributes<HTMLParagraphElement>;
function P({ className, ...props }: ParagraphProps) {
	return <p className={cn('leading-7', className)} {...props} />;
}
P.displayName = 'Paragraph';

export { P };
