import fs from 'node:fs';
import {
  startInProcessGateServer,
  writeLocalGateRecord,
  type LocalGateSpec
} from './local-gate.js';

const [, , cwd, specPath] = process.argv;

if (!cwd || !specPath || !fs.existsSync(specPath)) {
  process.exit(1);
}

const spec = JSON.parse(fs.readFileSync(specPath, 'utf8')) as LocalGateSpec;
const ttlMs = Math.max(1000, Date.parse(spec.expires_at) - Date.now());

startInProcessGateServer({ cwd, spec, autoClose: true })
  .then(({ server, port, url, resolved }) => {
    writeLocalGateRecord(cwd, {
      id: spec.id,
      type: spec.type,
      provider: spec.provider,
      title: spec.title,
      reason: spec.reason,
      risk: spec.risk,
      status: 'pending',
      url,
      port,
      pid: process.pid,
      expires_at: spec.expires_at,
      action: spec.action,
      metadata: spec.metadata
    });

    // Clean up capability spec once server is initialized
    try {
      fs.unlinkSync(specPath);
    } catch {
      // ignore
    }

    const timer = setTimeout(() => {
      writeLocalGateRecord(cwd, {
        id: spec.id,
        type: spec.type,
        provider: spec.provider,
        title: spec.title,
        reason: spec.reason,
        risk: spec.risk,
        status: 'expired',
        url,
        port,
        expires_at: spec.expires_at,
        resolved_at: new Date().toISOString(),
        action: spec.action,
        metadata: spec.metadata
      });
      server.close(() => process.exit(0));
    }, ttlMs);

    resolved.then(() => {
      clearTimeout(timer);
      setTimeout(() => process.exit(0), 250);
    });
  })
  .catch(() => {
    process.exit(1);
  });
