import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');
const RELEASE_DIR = path.resolve(ROOT_DIR, 'release');

const SINGLE_SCO_PACKAGES = [
  {
    zipName: 'scorm-case-01-v1.0.zip',
    manifestId: 'AU_PARAPLANNING_PREVET_QA_CASE_01_V1',
    orgId: 'ORG_PREVET_QA_CASE_01',
    itemId: 'ITEM_CASE_01',
    title: 'Level 1 Foundational — Mid-Career Accumulators (Daniel & Priya Mercer)',
    parameters: '?scenario=case-01',
  },
  {
    zipName: 'scorm-case-02-v1.0.zip',
    manifestId: 'AU_PARAPLANNING_PREVET_QA_CASE_02_V1',
    orgId: 'ORG_PREVET_QA_CASE_02',
    itemId: 'ITEM_CASE_02',
    title: 'Level 2 Intermediate — Pre-Retirement & Age Pension Transition (Alex & Sam Mercer)',
    parameters: '?scenario=case-02',
  },
  {
    zipName: 'scorm-hub-v1.0.zip',
    manifestId: 'AU_PARAPLANNING_PREVET_QA_HUB_V1',
    orgId: 'ORG_PREVET_QA_HUB',
    itemId: 'ITEM_HUB',
    title: 'PlanCheck — Australian Paraplanning QA Simulator (Scenario Hub)',
    parameters: null,
  },
];

const IGNORED_FILES = new Set(['imsmanifest.xml', '.DS_Store', 'Thumbs.db']);
const TEXT_EXTS = new Set(['.html', '.js', '.css', '.json']);
const BRAND_AUDIT_EXTS = new Set(['.html', '.js', '.css']);
const PORTFOLIO_HEX_RE = /#(?:43307a|6d4cc2|fde68a)\b/gi;
const EXTERNAL_URL_RE = /(?:https?:\/\/[^\s"'`<>)]+|fonts\.googleapis|fonts\.gstatic|unpkg\.com|jsdelivr)/gi;
const ALLOWED_NON_NETWORK_URL_RE = /^https?:\/\/(?:www\.w3\.org\/|react\.dev\/errors|reactjs\.org\/|tailwindcss\.com(?:\/|$))/i;

function escapeXml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function collectDistFiles(dir, baseDir = dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (IGNORED_FILES.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectDistFiles(fullPath, baseDir));
    } else if (entry.isFile()) {
      const relPosix = path.relative(baseDir, fullPath).split(path.sep).join('/');
      files.push(relPosix);
    }
  }

  return files.sort();
}

function scanDistForExternalCdns(relFiles) {
  const violations = [];

  for (const rel of relFiles) {
    const ext = path.extname(rel).toLowerCase();
    if (!TEXT_EXTS.has(ext)) continue;
    const content = fs.readFileSync(path.join(DIST_DIR, rel), 'utf-8');
    const matches = content.match(EXTERNAL_URL_RE);
    if (!matches) continue;

    for (const match of matches) {
      if (ALLOWED_NON_NETWORK_URL_RE.test(match)) continue;
      violations.push(`${rel}: ${match}`);
    }
  }

  if (violations.length > 0) {
    throw new Error(`Zero-CDN audit failed in dist/:\n${violations.join('\n')}`);
  }
}

function scanDistForPortfolioHexLeaks(relFiles) {
  const violations = [];

  for (const rel of relFiles) {
    const ext = path.extname(rel).toLowerCase();
    if (!BRAND_AUDIT_EXTS.has(ext)) continue;
    const content = fs.readFileSync(path.join(DIST_DIR, rel), 'utf-8');
    const matches = content.match(PORTFOLIO_HEX_RE);
    if (!matches) continue;
    const unique = [...new Set(matches.map((m) => m.toUpperCase()))];
    violations.push(`${rel}: ${unique.join(', ')} (${matches.length} occurrence(s))`);
  }

  if (violations.length > 0) {
    throw new Error(`Portfolio hex leak audit failed in dist/:\n${violations.join('\n')}`);
  }
}

function parseEditionArg(argv) {
  const eqArg = argv.find((a) => a.startsWith('--edition='));
  if (eqArg) {
    return eqArg.slice('--edition='.length).trim().toLowerCase();
  }
  const idx = argv.indexOf('--edition');
  if (idx !== -1 && argv[idx + 1]) {
    return argv[idx + 1].trim().toLowerCase();
  }
  if (argv.includes('--neutral')) return 'neutral';
  if (argv.includes('--company')) return 'company';
  return (process.env.VITE_EDITION ?? 'portfolio').trim().toLowerCase();
}

function buildSingleScoManifestXml(pkg, distFiles) {
  const paramAttr = pkg.parameters ? ` parameters="${escapeXml(pkg.parameters)}"` : '';
  const fileTags = distFiles.map((f) => `      <file href="${escapeXml(f)}"/>`).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="${escapeXml(pkg.manifestId)}" version="1.0.0"
          xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2"
          xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2"
          xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
          xsi:schemaLocation="http://www.imsproject.org/xsd/imscp_rootv1p1p2 imscp_rootv1p1p2.xsd
                              http://www.adlnet.org/xsd/adlcp_rootv1p2 adlcp_rootv1p2.xsd">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>1.2</schemaversion>
  </metadata>
  <organizations default="${escapeXml(pkg.orgId)}">
    <organization identifier="${escapeXml(pkg.orgId)}">
      <title>${escapeXml(pkg.title)}</title>
      <item identifier="${escapeXml(pkg.itemId)}" identifierref="RES_APP"${paramAttr}>
        <title>${escapeXml(pkg.title)}</title>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="RES_APP" type="webcontent" adlcp:scormtype="sco" href="index.html">
${fileTags}
    </resource>
  </resources>
</manifest>
`;
}

function validateManifestXml(xml, pkg, distFiles) {
  if (!xml.includes(`identifier="${pkg.itemId}"`)) {
    throw new Error(`Manifest missing frozen item identifier "${pkg.itemId}".`);
  }
  if (!xml.includes('adlcp:scormtype="sco"')) {
    throw new Error(`Manifest for ${pkg.zipName} missing lowercase adlcp:scormtype="sco".`);
  }
  if (xml.includes('scormType=')) {
    throw new Error(`Manifest for ${pkg.zipName} contains non-compliant camelCase scormType=.`);
  }
  if (/masteryscore/i.test(xml)) {
    throw new Error(`Manifest for ${pkg.zipName} must not include <adlcp:masteryscore> (causes Moodle 4.5 Review Mode lock).`);
  }
  const itemMatches = xml.match(/<item\b/g) ?? [];
  if (itemMatches.length !== 1) {
    throw new Error(`Single-SCO manifest for ${pkg.zipName} must have exactly 1 <item>, found ${itemMatches.length}.`);
  }
  const fileHrefMatches = [...xml.matchAll(/<file href="([^"]+)"\/>/g)].map((m) => m[1]);
  if (fileHrefMatches.length !== distFiles.length) {
    throw new Error(
      `Manifest <file> count (${fileHrefMatches.length}) does not match dist files (${distFiles.length}).`
    );
  }
  for (const rel of distFiles) {
    if (!fileHrefMatches.includes(escapeXml(rel))) {
      throw new Error(`Manifest missing <file href="${rel}"/>.`);
    }
  }
}

function main() {
  const skipBuild = process.argv.includes('--skip-build');
  const requireBrand = process.argv.includes('--require-brand');
  const edition = parseEditionArg(process.argv.slice(2));

  if (!['portfolio', 'neutral', 'company'].includes(edition)) {
    throw new Error(
      `Unsupported edition "${edition}". Expected "portfolio", "neutral", or "company".`
    );
  }

  if (!skipBuild) {
    execFileSync('npm', ['run', 'build'], {
      cwd: ROOT_DIR,
      stdio: 'inherit',
      env: {
        ...process.env,
        VITE_EDITION: edition,
        ...(requireBrand ? { VITE_REQUIRE_BRAND: '1' } : {}),
      },
    });
  }

  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    throw new Error('dist/index.html not found. Run npm run build first.');
  }
  if (!fs.existsSync(path.join(DIST_DIR, 'scenarios/manifest.json'))) {
    throw new Error('dist/scenarios/manifest.json not found.');
  }

  const distFiles = collectDistFiles(DIST_DIR);
  scanDistForExternalCdns(distFiles);
  if (edition === 'neutral' || edition === 'company') {
    scanDistForPortfolioHexLeaks(distFiles);
  }

  console.log(`Packaging SCORM 1.2 ZIPs (edition=${edition})...`);

  fs.mkdirSync(RELEASE_DIR, { recursive: true });

  let failed = 0;

  for (const pkg of SINGLE_SCO_PACKAGES) {
    const outZipPath = path.join(RELEASE_DIR, pkg.zipName);
    const stageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'scorm-pkg-'));

    try {
      for (const rel of distFiles) {
        const srcPath = path.join(DIST_DIR, rel);
        const destPath = path.join(stageDir, rel);
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        fs.copyFileSync(srcPath, destPath);
      }

      const manifestXml = buildSingleScoManifestXml(pkg, distFiles);
      validateManifestXml(manifestXml, pkg, distFiles);
      fs.writeFileSync(path.join(stageDir, 'imsmanifest.xml'), manifestXml, 'utf-8');

      if (fs.existsSync(outZipPath)) {
        fs.rmSync(outZipPath, { force: true });
      }

      execFileSync('zip', ['-q', '-r', '-X', outZipPath, '.'], { cwd: stageDir });
      execFileSync('unzip', ['-tq', outZipPath]);

      const zipListing = execFileSync('unzip', ['-Z1', outZipPath], { encoding: 'utf-8' })
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      if (!zipListing.includes('imsmanifest.xml')) {
        throw new Error(`${pkg.zipName} does not contain imsmanifest.xml at ZIP root.`);
      }

      console.log(
        `[PASS] ${pkg.zipName} — SCO=${pkg.itemId} | Files=${distFiles.length} + imsmanifest.xml`
      );
    } catch (err) {
      failed += 1;
      console.error(
        `[FAIL] ${pkg.zipName} :: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      fs.rmSync(stageDir, { recursive: true, force: true });
    }
  }

  const total = SINGLE_SCO_PACKAGES.length;
  const status = failed === 0 ? 'PASS' : 'FAIL';
  console.log(`\nSTATUS: ${status} | Failed: ${failed} | Total: ${total}`);

  if (failed > 0) {
    process.exit(1);
  }
}

main();
