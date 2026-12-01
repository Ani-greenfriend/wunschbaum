/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  corePlugins: { preflight: false }, // the prototype's own CSS is the base
  theme: { extend: {} },
  plugins: [],
};
