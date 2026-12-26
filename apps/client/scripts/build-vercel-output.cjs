const { cp, mkdir, rm, writeFile } = require('node:fs/promises');
const { resolve } = require('node:path');

const repositoryRoot = resolve(__dirname, '../../..');
const projectRoot = resolve(__dirname, '..');
const clientDistDir = resolve(repositoryRoot, 'dist/apps/client');
const outputDir = resolve(repositoryRoot, '.vercel/output');
const functionDir = resolve(outputDir, 'functions/ssr.func');

const previewApiPaths = [
  'competitions/by-id',
  'fixture-(analyses|evaluations|events|lineups|statistics)',
  'fixtures/(by-date|by-id|by-team|competition-fixtures|head-to-head|match-latest)',
  'search',
  'standings/(match-standings|standings-by-id|start-top-five)',
  'team-coaches',
  'teams/by-id',
  'top-(assists|scorers)',
];

const previewApiRoutes = [
  {
    src: `^/preview-api/(${previewApiPaths.join('|')})/?$`,
    dest: 'https://reelscore-api.vercel.app/$1',
    methods: ['GET'],
    // Keep browser credentials and deployment authentication on the preview host.
    transforms: ['origin', 'cookie', 'authorization'].map((key) => ({
      type: 'request.headers',
      op: 'delete',
      target: { key },
    })),
  },
  { src: '^/preview-api(/.*)?$', status: 404 },
];

const responseHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://media.api-sports.io; font-src 'self' data:; connect-src 'self' https://reelscore-api.vercel.app https://media.api-sports.io; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
};

async function buildVercelOutput({ preview = false } = {}) {
  await rm(outputDir, { recursive: true, force: true });
  await mkdir(functionDir, { recursive: true });

  await cp(resolve(clientDistDir, 'browser'), resolve(outputDir, 'static'), {
    recursive: true,
  });
  await cp(resolve(clientDistDir, 'server'), resolve(functionDir, 'server'), {
    recursive: true,
  });
  await cp(resolve(clientDistDir, 'browser'), resolve(functionDir, 'browser'), {
    recursive: true,
  });
  await cp(
    resolve(projectRoot, 'vercel/ssr-handler.cjs'),
    resolve(functionDir, 'index.cjs')
  );

  await writeFile(
    resolve(functionDir, '.vc-config.json'),
    JSON.stringify(
      {
        runtime: 'nodejs24.x',
        handler: 'index.cjs',
        launcherType: 'Nodejs',
      },
      null,
      2
    )
  );

  await writeFile(
    resolve(outputDir, 'config.json'),
    JSON.stringify(
      {
        version: 3,
        routes: [
          {
            src: '/(.*)',
            headers: responseHeaders,
            continue: true,
          },
          ...(preview ? previewApiRoutes : []),
          {
            src: String.raw`^/ngsw-worker\.js$`,
            headers: {
              'Cache-Control': 'public, max-age=0, must-revalidate',
            },
            continue: true,
          },
          {
            src: String.raw`^/ngsw\.json$`,
            headers: {
              'Cache-Control': 'public, max-age=0, must-revalidate',
            },
            continue: true,
          },
          {
            src: String.raw`^/manifest\.webmanifest$`,
            headers: {
              'Cache-Control': 'public, max-age=0, must-revalidate',
            },
            continue: true,
          },
          {
            src: '^/$',
            dest: '/ssr',
          },
          {
            handle: 'filesystem',
          },
          {
            src: '/(.*)',
            dest: '/ssr',
          },
        ],
      },
      null,
      2
    )
  );
}

module.exports = { buildVercelOutput };

async function runBuild(isMainModule = require.main === module) {
  if (!isMainModule) {
    return;
  }

  try {
    await buildVercelOutput({ preview: process.argv.includes('--preview') });
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

module.exports.runBuild = runBuild;

void runBuild();
