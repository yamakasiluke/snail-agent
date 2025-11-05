import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
    test: {
        globals: true,               // no need to import describe/it/expect
        environment: "node",         // or "jsdom" if testing browser DOM
        include: ["tests/**/*.test.{js,jsx,ts,tsx}", "**/tests/**/*.test.{js,jsx,ts,tsx}"],
        exclude: ["node_modules", "dist"],
        coverage: {
            provider: "v8",
            reporter: ["text", "html", "lcov"],
            reportsDirectory: './coverage',
            exclude: [
                "tests/**",
                "node_modules/**",
                "vitest.config.js",
                "coverage/**",
            ],
            lines: 80,      // coverage thresholds
            functions: 80,
            branches: 70,
            statements: 80,
        },
        snapshotFormat: {
            escapeString: false,
            printBasicPrototype: false,
        },
        hookTimeout: 5000,
        reporters: ["default"],
    },
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./"), // so you can `import '@/prompt.js'`
        },
    },
});
