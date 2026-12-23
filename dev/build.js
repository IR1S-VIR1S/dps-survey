// Builds the survey page into the repository root (served by GitHub Pages). The questions, checks and totals are
// copied from script/DPS_Survey.gs, so the page and the workbook can never disagree.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..'), src = path.join(__dirname, 'src');
const out = process.env.DPS_OUT ? path.resolve(process.env.DPS_OUT) : root;
const gs = fs.readFileSync(path.join(root, 'script', 'DPS_Survey.gs'), 'utf8').split('\n');
const at = (re) => { const i = gs.findIndex((l) => re.test(l)); if (i < 0) throw new Error('marker missing: ' + re); return i; };
const start = at(/^const CFG = \{/), end = at(/^\/\/  GOOGLE SERVICES/) - 1;
const logic = ['// GENERATED from script/DPS_Survey.gs by dev/build.js. Do not edit by hand.', "'use strict';"].concat(gs.slice(start, end)).join('\n') + '\n';
if (/SpreadsheetApp|PropertiesService|DriveApp|Utilities\.|LockService/.test(logic)) throw new Error('the shared block calls a Google service');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'logic.js'), logic);
const copy = ['boot.js', 'index.html', 'app.js', 'app.css', 'manifest.webmanifest', 'qrcode.js', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png',
  'pi.html', 'pi.js', 'stats.js', 'pi.css', 'pi.webmanifest', 'pi-icon-192.png', 'pi-icon-512.png', 'pi-apple-touch-icon.png'];
copy.forEach((f) => fs.copyFileSync(path.join(src, f), path.join(out, f)));
const files = ['./', 'boot.js', 'index.html', 'app.js', 'app.css', 'logic.js', 'qrcode.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'pi.html', 'pi.js', 'stats.js', 'pi.css', 'pi.webmanifest', 'pi-icon-192.png', 'pi-icon-512.png', 'pi-apple-touch-icon.png'];
const h = crypto.createHash('sha256'); files.slice(1).forEach((f) => h.update(fs.readFileSync(path.join(out, f))));
const ver = h.digest('hex').slice(0, 12);
fs.writeFileSync(path.join(out, 'sw.js'), fs.readFileSync(path.join(src, 'sw.js'), 'utf8').replace('__CACHE__', 'sts-' + ver).replace('__FILES__', JSON.stringify(files)));
['app.js', 'pi.js'].forEach((f) => { const ap = path.join(out, f); fs.writeFileSync(ap, fs.readFileSync(ap, 'utf8').replace("'__BUILD__'", "'" + ver + "'")); });
console.log('built', out, 'version', ver);
