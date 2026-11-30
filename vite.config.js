import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

const keyPath = fileURLToPath(new URL('./.certs/dev-key.pem', import.meta.url));
const certPath = fileURLToPath(new URL('./.certs/dev.pem', import.meta.url));
const hasTrustedCertificate = existsSync(keyPath) && existsSync(certPath);

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Use a local trusted certificate when provided; otherwise generate dev TLS.
    ...(!hasTrustedCertificate ? [basicSsl()] : []),
  ],
  server: {
    host: '0.0.0.0',
    https: hasTrustedCertificate
      ? { key: readFileSync(keyPath), cert: readFileSync(certPath) }
      : undefined,
  },
});
