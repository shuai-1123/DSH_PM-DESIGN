function invitationPath(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'pm-design:' || url.hostname !== 'invite' || url.search || url.hash) return null;
    const match = url.pathname.match(/^\/team\/([A-Za-z0-9_-]{8,128})$/);
    return match ? `/invite/team/${match[1]}` : null;
  } catch { return null; }
}
module.exports = { invitationPath };
