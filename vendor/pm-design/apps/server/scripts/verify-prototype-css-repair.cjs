const { app, BrowserWindow } = require("electron");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const directory = path.resolve(process.argv[2]);
const audit = JSON.parse(fs.readFileSync(path.join(directory, "audit.json"), "utf8"))
  .filter((item) => item.changed);

function sha(data) {
  return crypto.createHash("sha256").update(data).digest("hex");
}

async function capture(win, file) {
  const started = Date.now();
  await win.loadFile(file);
  await win.webContents.insertCSS("*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}");
  await new Promise((resolve) => setTimeout(resolve, 300));
  const png = (await win.webContents.capturePage()).toPNG();
  return { hash: sha(png), bytes: png.length, loadMs: Date.now() - started };
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: false,
    width: 1280,
    height: 800,
    webPreferences: { javascript: false, contextIsolation: true },
  });
  const report = [];
  try {
    for (const item of audit) {
      const before = await capture(win, path.join(directory, `${item.id}.before.html`));
      const after = await capture(win, path.join(directory, `${item.id}.candidate.html`));
      report.push({ id: item.id, name: item.name, before, after, identical: before.hash === after.hash });
    }
    fs.writeFileSync(path.join(directory, "visual-verification.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    app.exit(report.every((item) => item.identical) ? 0 : 2);
  } catch (error) {
    console.error(error);
    app.exit(1);
  }
});
