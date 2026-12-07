import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/**/*.{ts,tsx}",
    "../../packages/ui/src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        oracle: {
          bg: "var(--oracle-bg)",
          surface: "var(--oracle-surface)",
          elevated: "var(--oracle-surface-elevated)",
          border: "var(--oracle-border)",
          text: "var(--oracle-text)",
          muted: "var(--oracle-text-muted)",
          accent: "var(--oracle-accent)",
          yes: "var(--oracle-yes)",
          no: "var(--oracle-no)",
          warn: "var(--oracle-warn)",
          danger: "var(--oracle-danger)",
        },
      },
    },
  },
  plugins: [],
};

export default config;
