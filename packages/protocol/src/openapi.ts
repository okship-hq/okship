import { z } from 'zod';
import {
  AuditResultSchema,
  EntitlementSchema,
  EnvelopeSchema,
  GateSchema,
  MandateSchema,
  ProjectStateSchema
} from './schemas.js';

export function toJsonSchemaSafe(schema: z.ZodType): Record<string, unknown> {
  return z.toJSONSchema(schema, {
    target: 'draft-2020-12',
    unrepresentable: 'any'
  }) as Record<string, unknown>;
}

export function buildAllJsonSchemas(): Record<string, Record<string, unknown>> {
  return {
    envelope: toJsonSchemaSafe(EnvelopeSchema),
    gate: toJsonSchemaSafe(GateSchema),
    mandate: toJsonSchemaSafe(MandateSchema),
    entitlement: toJsonSchemaSafe(EntitlementSchema),
    state: toJsonSchemaSafe(ProjectStateSchema),
    audit: toJsonSchemaSafe(AuditResultSchema)
  };
}

export function buildOpenApiSpec(): Record<string, unknown> {
  const schemas = buildAllJsonSchemas();
  return {
    openapi: '3.1.0',
    info: {
      title: 'okship Cloud API',
      version: '1.0.0',
      description:
        'HTTP API for okship human approval gates, device login (RFC 8628), deterministic URL audits, entitlements, and receipts.',
      contact: {
        name: 'okship-hq',
        url: 'https://okship.vyrakit.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [{ url: 'https://okship.vyrakit.com', description: 'Production' }],
    paths: {
      '/api/v1/health': {
        get: {
          operationId: 'getHealth',
          summary: 'Service health check',
          responses: { '200': { description: 'Healthy' } }
        }
      },
      '/api/v1/audit': {
        post: {
          operationId: 'runAudit',
          summary: 'Run deterministic zero-LLM launch audit on a public URL',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['url'],
                  properties: { url: { type: 'string', format: 'uri' } }
                }
              }
            }
          },
          responses: {
            '200': {
              description: 'Audit report',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      share_url: { type: 'string' },
                      result: { $ref: '#/components/schemas/audit' }
                    }
                  }
                }
              }
            },
            '400': { description: 'Invalid or blocked URL' },
            '429': { description: 'Rate limited' }
          }
        }
      },
      '/api/v1/gates': {
        get: {
          operationId: 'listGates',
          summary: 'List approval gates for the signed-in user or device',
          responses: { '200': { description: 'List of gates' } }
        },
        post: {
          operationId: 'createGate',
          summary: 'Create a human approval gate for mobile or browser review',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['type', 'provider', 'title', 'reason', 'risk'],
                  properties: {
                    type: { type: 'string', enum: ['auth', 'confirm', 'input', 'payment'] },
                    provider: { type: 'string' },
                    title: { type: 'string' },
                    reason: { type: 'string' },
                    risk: { type: 'string', enum: ['low', 'medium', 'high'] },
                    metadata: { type: 'object' }
                  }
                }
              }
            }
          },
          responses: {
            '201': {
              description: 'Gate created',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/gate' }
                }
              }
            }
          }
        }
      },
      '/api/v1/gates/{id}': {
        get: {
          operationId: 'getGate',
          summary: 'Fetch gate status',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            '200': {
              description: 'Gate record',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/gate' } } }
            },
            '404': { description: 'Not found' }
          }
        }
      },
      '/api/v1/gates/{id}/events': {
        get: {
          operationId: 'streamGateEvents',
          summary: 'Stream Server-Sent Events until gate resolves',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'text/event-stream' } }
        }
      },
      '/api/v1/gates/{id}/decision': {
        post: {
          operationId: 'decideGate',
          summary: 'Human approval/denial endpoint (requires web human session)',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['decision'],
                  properties: {
                    decision: { type: 'string', enum: ['approved', 'denied'] },
                    note: { type: 'string' }
                  }
                }
              }
            }
          },
          responses: {
            '200': { description: 'Updated gate' },
            '401': { description: 'Human session required' }
          }
        }
      },
      '/api/v1/me/entitlements': {
        get: {
          operationId: 'getEntitlements',
          summary: 'Return plan entitlements (always free in v1 beta)',
          responses: {
            '200': {
              description: 'Entitlement',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/entitlement' } } }
            }
          }
        }
      },
      '/api/v1/device/code': {
        post: {
          operationId: 'startDeviceAuth',
          summary: 'Start RFC 8628 device authorization flow',
          responses: { '200': { description: 'Device and user code issued' } }
        }
      },
      '/api/v1/device/token': {
        post: {
          operationId: 'pollDeviceToken',
          summary: 'Poll RFC 8628 device token endpoint',
          responses: {
            '200': { description: 'Scoped device token issued' },
            '400': { description: 'authorization_pending or expired_token' }
          }
        }
      },
      '/api/v1/waitlist': {
        post: {
          operationId: 'joinWaitlist',
          summary: 'Join the Pro waitlist during free beta',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email'],
                  properties: {
                    email: { type: 'string', format: 'email' },
                    use_case: { type: 'string' }
                  }
                }
              }
            }
          },
          responses: { '201': { description: 'Added to waitlist' } }
        }
      }
    },
    components: {
      schemas
    }
  };
}
