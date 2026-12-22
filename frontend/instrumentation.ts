// Execute une seule fois par Next.js au demarrage du serveur
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
    await import('./instrumentation.node');
  }
}
