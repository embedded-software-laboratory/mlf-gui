import { useEffect, useState } from 'react';

export function useEventSource<T = unknown>(url: string): T[] {
	const [msg, setMsg] = useState<T[]>([]);

	useEffect(() => {
		setMsg([]);
		if (url === '') return;

		const source = new EventSource(url);
		source.onmessage = e => {
			setMsg(prev => [...prev, JSON.parse(e.data)]);
		};

		return () => source.close();
	}, [url]);

	return msg;
}
