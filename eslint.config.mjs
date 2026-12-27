import eslintConfigPrettier from "eslint-config-prettier";
import typescriptEslint from "@typescript-eslint/eslint-plugin";
import typescriptParser from "@typescript-eslint/parser";

export default [
    {
        files: ["**/*.{js,mjs,ts,tsx}"],
        ignores: ["**/node_modules/**", "**/.next/**", "**/dist/**", "**/.expo/**"],
        languageOptions: {
            parser: typescriptParser,
            parserOptions: {
                ecmaVersion: "latest",
                sourceType: "module"
            }
        },
        plugins: {
            "@typescript-eslint": typescriptEslint
        },
        rules: {
            "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
            "no-var": "error",
            eqeqeq: "error",
            curly: ["error", "all"],
            "no-console": "warn"
        }
    },
    eslintConfigPrettier
];
