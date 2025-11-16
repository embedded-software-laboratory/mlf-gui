import { Monitor, Moon, Sun } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTheme } from '@/components/theme-provider';
import { cn } from '@/lib/utils';
import { useCommandActions } from './command-menu';

export function ThemeToggle() {
	const { theme, setTheme } = useTheme();

	useCommandActions([
		{
			id: 'set_theme_light',
			heading: 'Theme',
			title: 'Set Theme to Light',
			action: () => setTheme('light'),
		},
		{
			id: 'set_theme_dark',
			heading: 'Theme',
			title: 'Set Theme to Dark',
			action: () => setTheme('dark'),
		},
		{
			id: 'set_theme_system',
			heading: 'Theme',
			title: 'Set Theme to System',
			action: () => setTheme('system'),
		},
	]);

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button variant="outline" size="icon" hint="Change Theme">
					<Sun
						className={cn(
							'absolute h-[1.2rem] w-[1.2rem] transition-all',
							theme === 'light' ? 'rotate-0 scale-100' : '-rotate-90 scale-0',
						)}
					/>
					<Moon
						className={cn(
							'absolute h-[1.2rem] w-[1.2rem] transition-all',
							theme === 'dark' ? 'rotate-0 scale-100' : '-rotate-90 scale-0',
						)}
					/>
					<Monitor
						className={cn(
							'absolute h-[1.2rem] w-[1.2rem] transition-all',
							theme === 'system' ? 'rotate-0 scale-100' : '-rotate-90 scale-0',
						)}
					/>
					<span className="sr-only">Toggle theme</span>
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuItem onClick={() => setTheme('light')}>
					Light
				</DropdownMenuItem>
				<DropdownMenuItem onClick={() => setTheme('dark')}>
					Dark
				</DropdownMenuItem>
				<DropdownMenuItem onClick={() => setTheme('system')}>
					System
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
