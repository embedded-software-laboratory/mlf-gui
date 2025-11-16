import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ReactNode } from '@tanstack/react-router';

interface StatisticProps {
	title: ReactNode;
	icon?: ReactNode;
	value: ReactNode;
	hint?: ReactNode;
	className?: string;
}
export default function Statistic({
	title,
	icon,
	value,
	hint,
	className,
}: StatisticProps) {
	return (
		<Card className={className}>
			<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
				<CardTitle className="text-sm font-medium">{title}</CardTitle>
				<div className="text-muted-foreground h-4 w-4">{icon}</div>
			</CardHeader>
			<CardContent>
				<div className="text-2xl font-bold">{value}</div>
				{hint && (
					<p className="text-muted-foreground overflow-ellipsis text-xs">
						{hint}
					</p>
				)}
			</CardContent>
		</Card>
	);
}
