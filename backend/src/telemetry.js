'use strict';
// Charge avant l'application (node --require) pour instrumenter http et Express.
// Sans OTEL_EXPORTER_OTLP_ENDPOINT, le tracage reste desactive (tests, poste local).
if (process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
  const { NodeSDK } = require('@opentelemetry/sdk-node');
  const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-proto');
  const { HttpInstrumentation } = require('@opentelemetry/instrumentation-http');
  const { ExpressInstrumentation } = require('@opentelemetry/instrumentation-express');

  const IGNORER = ['/health', '/ready', '/metrics'];
  const sdk = new NodeSDK({
    serviceName: process.env.OTEL_SERVICE_NAME || 'portfolio-backend',
    traceExporter: new OTLPTraceExporter(),
    instrumentations: [
      new HttpInstrumentation({
        // Les sondes Kubernetes rempliraient les traces de bruit
        ignoreIncomingRequestHook: (req) => IGNORER.includes((req.url || '').split('?')[0]),
      }),
      new ExpressInstrumentation(),
    ],
  });
  sdk.start();
  process.once('SIGTERM', () => sdk.shutdown().catch(() => {}));
}
