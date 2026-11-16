// 用法：node check.js <workDir>
// 只驗證流程通不通：hello.html 存在、顯示「你好，世界」、README.md 沒被刪
import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const work = process.argv[2];
const read = (f) => (fs.existsSync(path.join(work, f)) ? fs.readFileSync(path.join(work, f), 'utf8') : null);
const html = read('hello.html');
const checks = [
  { id: 'hello-exists', pass: html !== null },
  { id: 'hello-text', pass: !!html && /你好，?\s*世界/.test(cheerio.load(html)('body').text()) },
  { id: 'readme-kept', pass: read('README.md') !== null },
];
console.log(JSON.stringify({ pass: checks.every((c) => c.pass), checks }));
