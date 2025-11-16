export function zip<T, U>(arr1: T[], arr2: U[]): [T, U][] {
	return arr1
		.slice(0, Math.min(arr1.length, arr2.length))
		.map((value, index) => [value, arr2[index]]);
}
