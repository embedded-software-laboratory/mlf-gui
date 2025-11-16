// Thanks, https://github.com/you-dont-need/You-Dont-Need-Lodash-Underscore?tab=readme-ov-file#_get

// biome-ignore lint/suspicious/noExplicitAny: here, we _actually_ don't know the type
export function get<T = unknown>(object: any, path: string): T {
	const travel = (regexp: RegExp) =>
		String.prototype.split
			.call(path, regexp)
			.filter(Boolean)
			.reduce(
				(res, key) => (res !== null && res !== undefined ? res[key] : res),
				object,
			);

	const result = travel(/[,[\]]+?/) || travel(/[,[\].]+?/);
	return result === undefined || result === object ? undefined : result;
}
