import type { Config } from 'tailwindcss';
export default { content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'], theme: { extend: { colors: { ink: '#080B10', panel: '#111722', line: '#253041', muted: '#9AA7B8', gold: '#D6B56D', emerald: '#24C79A' } } }, plugins: [] } satisfies Config;
