import { type SetStateAction, useState } from 'react';

export function usePersistentState<T>(
	key: string,
	defaultValue: T,
): [T, (state: SetStateAction<T>) => void] {
	const [state, setState] = useState<T>(() => {
		const storedValue = localStorage.getItem(key);
		try {
			if (storedValue) {
				return JSON.parse(storedValue);
			}
		} catch (error) {
			console.error(error);
			return defaultValue;
		}
		return defaultValue;
	});

	const setAndStoreState = (value: SetStateAction<T>) => {
		const newState = value instanceof Function ? value(state) : value;
		localStorage.setItem(key, JSON.stringify(newState));
		setState(newState);
	};

	return [state, setAndStoreState];
}
