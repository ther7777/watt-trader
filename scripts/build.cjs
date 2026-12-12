'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const scripts = [];

// 保留入口文件的脚本顺序。内嵌脚本没有 defer 延迟执行语义，放到页面末尾再运行。
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="([\w.-]+\.css)">/g, (_, name) => {
    return '<style>\n' + read(name) + '\n</style>';
  })
  .replace(/<script defer src="([\w.-]+\.js)"><\/script>\s*/g, (_, name) => {
    const source = read(name);
    new vm.Script(source, { filename: name });
    if (/<\/script/i.test(source)) throw new Error(name + ' 包含脚本结束标签');
    scripts.push('<script>\n' + source + '\n</script>');
    return '';
  })
  .replace('</body>', () => scripts.join('\n') + '\n</body>');

if (!html.includes('<style>') || !scripts.length || /<script\b[^>]*src=|rel="stylesheet"/i.test(html)
    || !html.includes(scripts.at(-1))) {
  throw new Error('资源内嵌失败，请核对入口文件。');
}

const out = path.join(root, 'dist', 'watt-trader.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html, 'utf8');
console.log('已生成 dist/watt-trader.html，共内嵌 ' + scripts.length + ' 个脚本。');
