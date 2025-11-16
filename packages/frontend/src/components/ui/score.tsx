import Statistic from './statistic';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

type ScoreProps = {
	title: string;
	value: number;
	hint: string;
	suffix?: string;
	maxDigits?: number;
};
export function Score({
	title,
	value,
	hint,
	suffix,
	maxDigits = 2,
}: ScoreProps) {
	return (
		<Statistic
			title={title}
			value={
				<Tooltip>
					<TooltipTrigger>
						{Number(value.toFixed(maxDigits))}
						{suffix}
					</TooltipTrigger>
					<TooltipContent>
						{title}: {value}
						{suffix}
					</TooltipContent>
				</Tooltip>
			}
			hint={hint}
		/>
	);
}
