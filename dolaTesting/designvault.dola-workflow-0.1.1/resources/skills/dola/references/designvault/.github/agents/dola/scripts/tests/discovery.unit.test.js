import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { menu, discover, markSeen, gitEnvironment } from '../discovery.js';

test('選單動態加入技能、忽略支援目錄並去除 adapter 重複', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'dola-menu-'));
  try {
    const skill = (rel, name, desc) => { const p = path.join(root, rel); mkdirSync(p, { recursive: true }); writeFileSync(path.join(p, 'SKILL.md'), `---\nname: ${name}\ndescription: ${desc}\n---\n`); };
    skill('.github/skills/icon', 'icon', '產出圖示');
    skill('.agents/skills/icon', 'icon', 'adapter');
    skill('.github/skills/_core', 'support', '支援');
    skill('.github/skills/primevue/theme', 'theme', '|\n  主題檢查\n  與設定');
    assert.deepEqual(menu(root).map(s => s.name), ['icon', 'theme']);
    assert.equal(menu(root)[1].description, '主題檢查 與設定');
    skill('.github/skills/new', 'new', '新功能');
    assert.equal(menu(root).length, 3);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('首次、已讀、新版本、歷史改寫、損毀紀錄與 Git 不可用', () => {
  const fixture = mkdtempSync(path.join(tmpdir(), 'dola-updates-'));
  const root = path.join(fixture, 'repo');
  const state = path.join(fixture, 'state');
  mkdirSync(root);
  const git = (...args) => execFileSync('git', ['-c', `safe.directory=${root.split(path.sep).join('/')}`, '-C', root, ...args], { encoding: 'utf8', env: gitEnvironment(), stdio: 'pipe' }).trim();
  const commit = (text) => { writeFileSync(path.join(root, 'feature.txt'), text); git('add', '.'); git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'core.hooksPath=/dev/null', 'commit', '-m', text); };
  try {
    assert.equal(discover(root, state).status, 'git-unavailable');
    git('init'); commit('feat: initial');
    const first = discover(root, state);
    assert.equal(first.status, 'first-run');
    assert.equal(existsSync(state), false);
    markSeen(root, state, first.head);
    assert.equal(discover(root, state).status, 'unchanged');
    commit('feat: second');
    const second = discover(root, state);
    assert.equal(second.status, 'updated');
    assert.equal(second.changes.length, 1);
    assert.deepEqual(second.changes[0].paths, ['feature.txt']);
    assert.throws(() => markSeen(root, state, first.head), /HEAD/);
    assert.equal(discover(root, state).previous, first.head);
    markSeen(root, state, second.head);
    git('checkout', '--detach', first.head);
    assert.equal(discover(root, state).status, 'baseline-reset');
    writeFileSync(first.stateFile, '{bad json');
    assert.equal(discover(root, state).status, 'first-run');
    assert.ok(discover(root, state).stateWarning);
  } finally { rmSync(fixture, { recursive: true, force: true }); }
});
