import { atom, useAtom, useAtomValue } from 'jotai';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import {
	CommandDialog,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from './ui/command';

export type CommandAction = {
	id: string;
	title: ReactNode;
	heading?: string;
	page?: string;
} & ({ selectPage: string } | { action: () => void });

const activePage = atom<string | null>(null);
const availableActions = atom<CommandAction[]>([]);
const activeActions = atom(get =>
	get(availableActions).filter(
		action => action.page === (get(activePage) ?? undefined),
	),
);
const activeActionsGrouped = atom(get =>
	get(activeActions).reduce(
		(a, b) => {
			const heading = b.heading ?? '';
			if (!a[heading]) a[heading] = [];
			a[heading].push(b);
			return a;
		},
		{} as Record<string, CommandAction[]>,
	),
);

export const useCommandAction = (action: CommandAction) =>
	useCommandActions([action]);
export function useCommandActions(
	newActions: CommandAction[],
	deps: unknown[] = [],
) {
	const [_, setActions] = useAtom(availableActions);

	// biome-ignore lint/correctness/useExhaustiveDependencies: deps are responsibility of the caller
	const memoizedActions = useMemo(() => newActions, deps);

	useEffect(() => {
		setActions(oldActions => [...oldActions, ...memoizedActions]);

		const addedIds = memoizedActions.map(action => action.id);
		return () =>
			setActions(oldActions =>
				oldActions.filter(action => !addedIds.includes(action.id)),
			);
	}, [setActions, memoizedActions]);
}

export function CommandMenu() {
	const [open, setOpen] = useState(false);
	const [search, setSearch] = useState('');

	useEffect(() => {
		const down = (e: KeyboardEvent) => {
			if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
				e.preventDefault();
				setOpen(open => !open);
			}
		};
		document.addEventListener('keydown', down);
		return () => document.removeEventListener('keydown', down);
	}, []);

	const [_, setActivePage] = useAtom(activePage);
	const actionsByHeading = useAtomValue(activeActionsGrouped);

	// Clear search when closing
	useEffect(() => {
		if (open) return;
		setTimeout(() => {
			setSearch('');
			setActivePage(null);
		}, 200); // Avoid flicker during closing animation
	}, [open, setActivePage]);

	function runAction(action: CommandAction) {
		if ('action' in action) {
			setOpen(false);
			action.action();
		} else if ('selectPage' in action) {
			setActivePage(action.selectPage);
			setSearch('');
		}
	}

	function onKeyDown(e: React.KeyboardEvent) {
		if (e.key === 'Backspace' && search === '') setActivePage(null);
	}

	return (
		// @ts-ignore
		<CommandDialog open={open} onOpenChange={setOpen} onKeyDown={onKeyDown}>
			<CommandInput
				placeholder="Type a command or search..."
				value={search}
				onValueChange={setSearch}
				onBlur={() => setOpen(false)}
			/>
			<CommandList>
				<CommandEmpty>No results found.</CommandEmpty>
				{Object.entries(actionsByHeading).map(([heading, actions]) => (
					<CommandGroup key={heading} heading={heading}>
						{actions.map(action => (
							<CommandItem key={action.id} onSelect={() => runAction(action)}>
								{action.title}
							</CommandItem>
						))}
					</CommandGroup>
				))}
			</CommandList>
		</CommandDialog>
	);
}
