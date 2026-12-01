import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = [
  ...nextCoreWebVitals,
  {
    rules: {
      // Standard SSR hydration guards (localStorage/Notification) and modal form resets
      // intentionally synchronize client state inside effects.
      "react-hooks/set-state-in-effect": "off",
      // React Hook Form's watch() triggers an informational compiler warning.
      "react-hooks/incompatible-library": "off",
    },
  },
  {
    ignores: [
      ".next/**",
      ".next-verify/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "public/sw.js",
    ],
  },
];

export default eslintConfig;
