import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * .github/workflows/rebuild-after-sync.yml asks Netlify for a fresh build after
 * every Luma sync and daily. This runs the workflow's own `run:` script, read
 * from the YAML, both ways: without the secret it must skip with a ::notice::
 * and exit 0; with it, it must POST to the hook and never print the URL.
 */
const yaml = readFileSync(resolve(__dirname, '../../.github/workflows/rebuild-after-sync.yml'), 'utf8');
const runBlock = (() => {
    const lines = yaml.split('\n');
    const start = lines.findIndex((line) => /^\s+run: \|\s*$/.test(line));
    const indent = lines[start + 1].match(/^\s*/)![0].length;
    const body: string[] = [];
    for (const line of lines.slice(start + 1)) {
        if (line.trim() !== '' && line.match(/^\s*/)![0].length < indent) break;
        body.push(line.slice(indent));
    }
    return body.join('\n');
})();

function runStep(hookUrl: string) {
    return execFileSync('bash', ['-eo', 'pipefail', '-c', runBlock], {
        env: { PATH: process.env.PATH, NETLIFY_BUILD_HOOK_URL: hookUrl, GITHUB_EVENT_NAME: 'workflow_dispatch' },
        encoding: 'utf8',
    });
}

describe('rebuild-after-sync workflow', () => {
    it('triggers on the Luma sync, daily and by hand, reading only the named secret', () => {
        expect(yaml).toMatch(/workflow_run:\s*\n\s*workflows: \["Sync Events"\]/);
        expect(yaml).toMatch(/schedule:\s*\n\s*- cron: /);
        expect(yaml).toContain('workflow_dispatch:');
        expect(yaml).toContain('NETLIFY_BUILD_HOOK_URL: ${{ secrets.NETLIFY_BUILD_HOOK_URL }}');
        expect(yaml).not.toMatch(/echo[^\n]*\$\{?NETLIFY_BUILD_HOOK_URL/);
    });

    it('skips cleanly with a ::notice:: and exit 0 when the secret is missing', () => {
        const out = runStep('');
        expect(out).toContain('::notice::NETLIFY_BUILD_HOOK_URL is not set; skipping');
    });

    it('POSTs to the hook and never prints the URL when the secret is set', async () => {
        const hits: { method?: string; url?: string }[] = [];
        const server = createServer((req, res) => {
            hits.push({ method: req.method, url: req.url });
            req.resume();
            req.on('end', () => res.end('{}'));
        });
        await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
        const { port } = server.address() as AddressInfo;
        const secretPath = '/build_hooks/secret-token-do-not-print';
        try {
            const out = await new Promise<string>((done, fail) => {
                // execFileSync would block the server's own event loop, so run async.
                import('node:child_process').then(({ execFile }) =>
                    execFile(
                        'bash',
                        ['-eo', 'pipefail', '-c', runBlock],
                        {
                            env: {
                                PATH: process.env.PATH,
                                NETLIFY_BUILD_HOOK_URL: `http://127.0.0.1:${port}${secretPath}`,
                                GITHUB_EVENT_NAME: 'workflow_dispatch',
                            },
                            encoding: 'utf8',
                        },
                        (error, stdout, stderr) => (error ? fail(error) : done(stdout + stderr)),
                    ),
                );
            });
            expect(hits).toHaveLength(1);
            expect(hits[0].method).toBe('POST');
            expect(hits[0].url).toContain(secretPath);
            expect(out).not.toContain('secret-token-do-not-print');
            expect(out).not.toContain(String(port));
            expect(out).toContain('Netlify build requested');
        } finally {
            server.close();
        }
    });
});
