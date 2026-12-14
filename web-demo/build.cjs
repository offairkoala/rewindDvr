// Build a portable snapshot of the maintained TV screens, with an offline controller.
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
const frontend = path.resolve(root, '../source/frontend');
const preservedAssets = path.resolve(root, '../legacy/frontend');
const read = name => fs.readFileSync(path.join(frontend, name), 'utf8');
let tv = read('menu.html');
// Fonts: DM Sans (SIL OFL — free to embed and redistribute). Drop DMSans-{Light,Medium,Bold}.ttf
// and OFL.txt in the ./fonts folder next to this script. We embed each weight as a data: URI in
// place of the menu's /fonts/Texta-*.ttf references, then rename the CSS family label to DM Sans.
for (const weight of ['Light', 'Medium', 'Bold']) {
  const bytes = fs.readFileSync(path.join(root, 'fonts', `DMSans-${weight}.ttf`));
  tv = tv.replaceAll(`/fonts/Texta-${weight}.ttf`, 'data:font/ttf;base64,' + bytes.toString('base64'));
  tv = tv.replaceAll(`Texta ${weight}`, `DM Sans ${weight}`);
}
tv = tv.replaceAll('/phoenix.png', 'data:image/png;base64,' + fs.readFileSync(path.join(preservedAssets, 'phoenix.png')).toString('base64'));
tv = tv.replace('<link rel="stylesheet" href="/guide.css">', '<style>' + read('guide.css') + '</style>');
tv = tv.replace('<script src="/guide.js"></script>', '<script>' + fs.readFileSync(path.join(root, 'simulator.js'), 'utf8') + '</script><script>' + read('guide.js') + '</script>');
tv = tv.replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; font-src data:; connect-src \'none\'">');
tv = tv.replace('</body>', fs.readFileSync(path.join(root, 'tv-extras.html'), 'utf8') + '</body>');
let shell = fs.readFileSync(path.join(root, 'shell.html'), 'utf8');
shell = shell.replace('__TV_DOCUMENT__', JSON.stringify(tv).replaceAll('<', '\\u003c'));
fs.writeFileSync(path.join(root, 'Phoenix-TV-Demo.html'), shell);
console.log('Built Phoenix-TV-Demo.html (' + Math.round(Buffer.byteLength(shell) / 1024) + ' KB), with embedded fonts, artwork, screens and simulator.');
