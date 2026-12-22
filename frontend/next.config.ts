import type { NextConfig } from 'next';

const config: NextConfig = {
  // Image Docker minimale : seul le necessaire a l'execution est copie
  output: 'standalone',
  poweredByHeader: false,
  serverExternalPackages: [
    '@opentelemetry/sdk-node',
    '@opentelemetry/instrumentation-undici',
    '@prometheus-io/client',
  ],
};

export default config;
