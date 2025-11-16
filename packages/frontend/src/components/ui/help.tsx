import { CircleHelpIcon } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { HoverCard, HoverCardContent, HoverCardTrigger } from './hover-card';
import { cn } from '@/lib/utils';

type HelpProps = { className?: string };
export function Help({ className, children }: PropsWithChildren<HelpProps>) {
	return (
		<HoverCard>
			<HoverCardTrigger className={cn(className, 'cursor-pointer')}>
				<CircleHelpIcon size={26} />
			</HoverCardTrigger>
			<HoverCardContent className="text-sm">{children}</HoverCardContent>
		</HoverCard>
	);
}
