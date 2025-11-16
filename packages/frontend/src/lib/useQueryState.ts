import { useNavigate, useSearch } from '@tanstack/react-router';
import { type SetStateAction, useEffect } from 'react';
import { usePersistentState } from './usePersistentState';

export default function useQueryState<T>(
	key: string,
	defaultValue: T,
): [T, (state: SetStateAction<T>) => void] {
	const navigate = useNavigate();
	const val = useSearch({
		strict: false,
		select: q => (q as Record<string, T>)[key],
	});

	useEffect(() => {
		if (val !== undefined) return;

		// Set query to default value
		navigate({ search: { [key]: defaultValue }, replace: true });
	}, [val, navigate, key, defaultValue]);

	return [
		val ?? defaultValue,
		newval => navigate({ search: { [key]: newval } }),
	];
}

export function usePersistenQueryState<T>(
	key: string,
	defaultValue: T,
): [T, (state: SetStateAction<T>) => void] {
	const [stored, setStored] = usePersistentState(key, defaultValue);
	const [query, setQuery] = useQueryState(key, stored);

	// Ensure that the stored value is always in sync with the query
	useEffect(() => {
		if (query === stored) return;

		setStored(query);
	}, [query, stored, setStored]);

	return [query, setQuery];
}
