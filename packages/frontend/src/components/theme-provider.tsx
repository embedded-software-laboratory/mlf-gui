import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useState,
} from 'react';

type Theme = 'dark' | 'light' | 'system';

type ThemeProviderProps = {
	children: React.ReactNode;
	defaultTheme?: Theme;
	storageKey?: string;
};

type ThemeProviderState = {
	theme: Theme;
	setTheme: (theme: Theme) => void;
};

const initialState: ThemeProviderState = {
	theme: 'system',
	setTheme: () => null,
};

const ThemeProviderContext = createContext<ThemeProviderState>(initialState);

export function ThemeProvider({
	children,
	defaultTheme = 'system',
	storageKey = 'vite-ui-theme',
	...props
}: ThemeProviderProps) {
	const [theme, setTheme] = useState<Theme>(
		() => (localStorage.getItem(storageKey) as Theme) || defaultTheme,
	);

	const applyTheme = useCallback(
		(root: HTMLElement) => {
			root.classList.remove('light', 'dark', 'system');
			root.classList.add(theme);
			if (theme === 'system') {
				const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
					.matches
					? 'dark'
					: 'light';

				root.classList.add(systemTheme);
				return;
			}
		},
		[theme],
	);

	useEffect(() => {
		const root = window.document.documentElement;

		applyTheme(root);

		const eventSource = window.matchMedia('(prefers-color-scheme: dark)');
		eventSource.addEventListener('change', () => applyTheme(root));
		return () =>
			eventSource.removeEventListener('change', () => applyTheme(root));
	}, [applyTheme]);

	const value = {
		theme,
		setTheme: (theme: Theme) => {
			localStorage.setItem(storageKey, theme);
			setTheme(theme);
		},
	};

	return (
		<ThemeProviderContext.Provider {...props} value={value}>
			{children}
		</ThemeProviderContext.Provider>
	);
}

export const useTheme = () => {
	const context = useContext(ThemeProviderContext);

	if (context === undefined)
		throw new Error('useTheme must be used within a ThemeProvider');

	return context;
};

/// Like a read-only useTheme, but converts a system theme to light/dark
export function useComputedTheme(): 'light' | 'dark' {
	const { theme } = useTheme();
	const [, rerender] = useState({}); // Abuses useState to force hook to be re-evaluated

	useEffect(() => {
		const handler = (_: MediaQueryListEvent) => {
			if (theme !== 'system') return;
			rerender({});
		};

		const eventSource = window.matchMedia('(prefers-color-scheme: dark)');
		eventSource.addEventListener('change', handler);
		return () => eventSource.removeEventListener('change', handler);
	}, [theme]);

	if (theme === 'system') {
		return window.matchMedia('(prefers-color-scheme: dark)').matches
			? 'dark'
			: 'light';
	}
	return theme;
}
