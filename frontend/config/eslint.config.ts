import featureSliced from '@conarti/eslint-plugin-feature-sliced';
import eslint from '@eslint/js';
import angular from 'angular-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig([
    globalIgnores([
        'dist/**',
        'out-tsc/**',
        '.angular/**',
        'coverage/**',
        'node_modules/**',
        'test-results/**',
        'playwright-report/**',
        'blob-report/**',
    ]),
    {
        files: ['src/**/*.ts'],
        extends: [
            eslint.configs.recommended,
            ...tseslint.configs.recommended,
            ...tseslint.configs.stylistic,
            ...angular.configs.tsRecommended,
        ],
        processor: angular.processInlineTemplates,
        rules: {
            '@angular-eslint/directive-selector': [
                'error',
                { type: 'attribute', prefix: 'app', style: 'camelCase' },
            ],
            '@angular-eslint/component-selector': [
                'error',
                { type: ['element', 'attribute'], prefix: 'app', style: 'kebab-case' },
            ],
            '@angular-eslint/prefer-standalone': 'error',
            '@angular-eslint/component-class-suffix': 'off',
            '@angular-eslint/directive-class-suffix': 'off',
            '@typescript-eslint/explicit-function-return-type': [
                'error',
                {
                    allowExpressions: true,
                    allowTypedFunctionExpressions: true,
                    allowHigherOrderFunctions: true,
                    allowDirectConstAssertionInArrowFunctions: true,
                },
            ],
            '@typescript-eslint/no-explicit-any': 'warn',
            'no-console': ['error', { allow: ['warn', 'error'] }],
            // Shared UI/lib expose a separate API per component/library. Other segments expose their root.
            'no-restricted-imports': [
                'error',
                {
                    paths: [
                        { name: '@shared/ui', message: 'Import the individual UI component API.' },
                        { name: '@shared/lib', message: 'Import the individual library API.' },
                    ],
                    patterns: [
                        {
                            regex: '^@shared/(?:ui|lib)/[^/]+/.+|^@shared/(?!ui/|lib/)[^/]+/.+',
                            message: 'Import shared modules through their public API.',
                        },
                    ],
                },
            ],
        },
    },
    {
        ...featureSliced({
            layers: [
                { name: 'shared', hasSlices: false },
                'entities',
                'features',
                'widgets',
                'pages',
                { name: 'app', hasSlices: false },
            ],
            layersSlices: { allowTypeImports: false },
            // Segment-level validation also checks relative paths within slices.
            // Relative imports remain governed by absolute-relative and layers-slices.
            publicApi: {
                level: 'segments',
                ignoreImports: ['[.]/**', '../**', '@shared/ui/*', '@shared/lib/*'],
            },
            sortImports: false,
        }),
        files: ['src/**/*.ts'],
    },
    {
        files: ['src/{entities,features,widgets,pages}/*/*/**/index.ts'],
        rules: {
            'no-restricted-syntax': [
                'error',
                {
                    selector: 'Program',
                    message: 'Use the slice root index.ts as the only public API.',
                },
            ],
        },
    },
    {
        files: ['tests/**/*.ts'],
        extends: [eslint.configs.recommended, ...tseslint.configs.recommended],
    },
    {
        files: ['src/**/*.html', '**/*.ts/*.html'],
        extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
        rules: {
            '@angular-eslint/template/no-negated-async': 'error',
            '@angular-eslint/template/prefer-control-flow': 'error',
            '@angular-eslint/template/no-duplicate-attributes': 'error',
        },
    },
]);
