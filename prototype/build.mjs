// يبني النموذج النصي في ملف HTML واحد: prototype/dist/index.html
import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';

const out = await build({
  entryPoints: ['prototype/main.ts'], bundle: true, write: false,
  format: 'iife', target: 'es2019', minify: true, charset: 'utf8',
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>سلالة — نموذج تجريبي</title>
<style>
body{margin:0;font:17px/1.6 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;background:#fff;color:#111}
#app{max-width:560px;margin:0 auto;padding:12px 16px 40px}
header{border-bottom:1px solid #ccc;padding-bottom:8px;font-size:15px}
.m{display:flex;align-items:center;gap:8px}.m span{width:52px}.m meter{flex:1;height:14px}.m b{width:28px;text-align:left}
.low{color:#b00020}
.card{margin:16px 0;padding:16px;border:2px solid #111}
.q{font-size:19px;margin:0 0 14px}
button{display:block;width:100%;min-height:48px;margin:8px 0;font:inherit;font-weight:600;background:#111;color:#fff;border:0;cursor:pointer}
button.sec{background:#fff;color:#111;border:2px solid #111}
button.link{background:none;color:#555;text-decoration:underline;width:auto;min-height:44px}
.outcome{margin:12px 0 0;padding:8px 12px;background:#f1f1f1;font-style:italic}
details{margin:12px 0}summary{cursor:pointer;font-weight:600;min-height:32px}
ul{padding-inline-start:18px;margin:6px 0;font-size:15px}small{color:#666}
textarea{width:100%;font:inherit;font-size:16px;margin-top:8px}
:root{color-scheme:light}
</style>
</head>
<body>
<div id="app"></div>
<script>${js}</script>
</body>
</html>
`;
mkdirSync('prototype/dist', { recursive: true });
writeFileSync('prototype/dist/index.html', html);
console.log(`prototype/dist/index.html (${(html.length / 1024).toFixed(1)} KB)`);
