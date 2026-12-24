const fs = require('node:fs');
const path = require('node:path');

function selectBundledRelease(feed, version) {
  const release = feed?.version === version ? feed : feed?.history?.find(item => item.version === version);
  const items = Array.isArray(release?.items) && release.items.length ? release.items :
    release?.notes?.trim() ? [{ id: 'legacy-notes', category: '更新', title: '本次更新内容', description: release.notes.trim(), imageUrl: '' }] : [];
  return { version, items };
}

function readInstalledRelease(resourcesPath, userDataPath, version) {
  try {
    const release = JSON.parse(fs.readFileSync(path.join(resourcesPath, 'release-highlights.json'), 'utf8'));
    if (release.version !== version || !Array.isArray(release.items) || !release.items.length) return null;
    let acknowledged = [];
    try { acknowledged = JSON.parse(fs.readFileSync(path.join(userDataPath, 'release-highlights-seen.json'), 'utf8')); } catch { /* first use */ }
    return { ...release, acknowledged: Array.isArray(acknowledged) && acknowledged.includes(version) };
  } catch { return null; }
}

function acknowledgeRelease(userDataPath, version) {
  const file = path.join(userDataPath, 'release-highlights-seen.json');
  let seen = [];
  try { seen = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* first use */ }
  if (!Array.isArray(seen)) seen = [];
  fs.mkdirSync(userDataPath, { recursive: true });
  fs.writeFileSync(file + '.tmp', JSON.stringify([...new Set([...seen.filter(v => typeof v === 'string'), version])].slice(-100)));
  fs.renameSync(file + '.tmp', file);
  return { ok: true };
}

module.exports = { selectBundledRelease, readInstalledRelease, acknowledgeRelease };
