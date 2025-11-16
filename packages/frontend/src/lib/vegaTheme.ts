import type { Config } from 'vega-lite';

const lightColor = '#ffffff';

const baseTheme: Config = {
	font: 'Inter',
};

const darkTheme: Config = {
	background: '#020617',

	view: {
		stroke: lightColor,
	},

	title: {
		color: lightColor,
		subtitleColor: lightColor,
	},

	style: {
		'guide-label': {
			fill: lightColor,
		},
		'guide-title': {
			fill: lightColor,
		},
		rule: {
			color: lightColor,
		},
	},
};

export { darkTheme, baseTheme };
