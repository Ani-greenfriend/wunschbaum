import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // API calls go to the Netlify functions (/api/*); run `npx netlify dev` for both together.
});
