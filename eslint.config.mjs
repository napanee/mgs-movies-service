import {resolve} from 'node:path';

import {fixupPluginRules} from '@eslint/compat';
import stylistic from '@stylistic/eslint-plugin';
import {defineConfig, globalIgnores} from 'eslint/config';
import importAlias from 'eslint-plugin-import-alias';
import importX from 'eslint-plugin-import-x';
import oxlint from 'eslint-plugin-oxlint';
import perfectionist from 'eslint-plugin-perfectionist';
import tseslint from 'typescript-eslint';


export default defineConfig(
	globalIgnores(['dist', '**/.*', '**/*.helper.ts', '**/graphql-types.ts']),

	{
		files: ['**/*.{js,mjs,ts,mts,tsx}'],
		extends: [tseslint.configs.recommended],
		plugins: {
			'@stylistic': stylistic,
			'import-alias': fixupPluginRules(importAlias),
			'import-x': importX,
			perfectionist,
		},
		languageOptions: {
			parserOptions: {
				projectService: {
					allowDefaultProject: ['eslint.config.mjs', 'vite.config.mts'],
				},
				tsconfigRootDir: import.meta.dirname,
				ecmaFeatures: {
					jsx: true,
				},
			},
		},
		settings: {
			'import-x/resolver': {
				typescript: {
					alwaysTryTypes: true,
					project: resolve(import.meta.dirname, 'tsconfig.json'),
				},
			},
		},
		rules: {
			'@stylistic/arrow-parens': ['error', 'always'],
			'@stylistic/comma-dangle': [
				'error',
				{
					arrays: 'always-multiline',
					objects: 'always-multiline',
					imports: 'always-multiline',
					exports: 'always-multiline',
					functions: 'never',
				},
			],
			'@stylistic/indent': ['error', 'tab'],
			'@stylistic/list-style': [
				'error',
				{
					singleLine: {spacing: 'never'},
					overrides: {
						'[]': 'off',
						'()': 'off',
						'<>': 'off',
					},
				},
			],
			'@stylistic/max-len': [
				'error',
				{
					code: 120,
					ignoreComments: true,
				},
			],
			'@stylistic/member-delimiter-style': [
				'error',
				{
					multiline: {
						delimiter: 'semi',
						requireLast: true,
					},
					singleline: {
						delimiter: 'semi',
						requireLast: false,
					},
					multilineDetection: 'brackets',
				},
			],
			'@stylistic/no-multiple-empty-lines': [
				'error',
				{
					max: 2,
					maxBOF: 0,
					maxEOF: 1,
				},
			],
			'@stylistic/no-trailing-spaces': 'error',
			'@stylistic/no-whitespace-before-property': 'error',
			'@stylistic/nonblock-statement-body-position': ['error', 'below'],
			'@stylistic/padded-blocks': ['error', 'never'],
			'@stylistic/padding-line-between-statements': [
				'error',
				{blankLine: 'always', prev: ['const', 'let', 'if', 'for'], next: '*'},
				{blankLine: 'any', prev: ['const', 'let'], next: ['const', 'let']},
				{blankLine: 'always', prev: '*', next: 'return'},
			],
			'@stylistic/quotes': ['error', 'single'],
			'@stylistic/semi': 'error',
			'@stylistic/space-before-blocks': 'error',
			'@stylistic/space-before-function-paren': [
				'error',
				{
					anonymous: 'never',
					named: 'never',
					asyncArrow: 'always',
				},
			],
			'@stylistic/space-in-parens': ['error', 'never'],

			'import-alias/import-alias': ['error', {relativeDepth: 1}],

			'import-x/order': [
				'error',
				{
					alphabetize: {
						order: 'asc',
						caseInsensitive: true,
					},
					groups: ['builtin', 'external', 'internal', 'sibling', 'index', 'parent'],
					pathGroups: [
						{
							pattern: '@pages/**',
							group: 'internal',
							position: 'before',
						},
						{
							pattern: '~/**',
							group: 'internal',
							position: 'before',
						},
					],
					'newlines-between': 'always',
				},
			],

			'@typescript-eslint/naming-convention': [
				'error',
				{
					selector: 'variable',
					types: ['boolean'],
					format: ['PascalCase'],
					prefix: ['can', 'has', 'is'],
				},
			],

			'perfectionist/sort-interfaces': [
				'error',
				{
					type: 'alphabetical',
					order: 'asc',
					ignoreCase: false,
					groups: ['required-member', 'optional-member'],
				},
			],
		},
	},

	// Plain JS files are not part of the TS project.
	{
		files: ['**/*.{js,mjs}'],
		extends: [tseslint.configs.disableTypeChecked],
		rules: {
			'@typescript-eslint/naming-convention': 'off',
		},
	},

	// Keep last: disable rules covered by oxlint (.oxlintrc.json).
	...oxlint.buildFromOxlintConfigFile(resolve(import.meta.dirname, '.oxlintrc.json'))
);
