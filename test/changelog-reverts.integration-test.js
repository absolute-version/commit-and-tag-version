import shell from 'shelljs';
import fs from 'fs';

async function exec(opt) {
  vi.resetModules();
  const { default: cli } = await import('../command');
  opt = cli.parse(`commit-and-tag-version ${opt} --silent`);
  opt.skip = { commit: true, tag: true };
  const { default: standardVersion } = await import('../index');
  return standardVersion(opt);
}

function setupTempGitRepo() {
  shell.rm('-rf', 'changelog-reverts-temp');
  shell.config.silent = true;
  shell.mkdir('changelog-reverts-temp');
  shell.cd('changelog-reverts-temp');
  shell.exec('git init');
  shell.exec('git config commit.gpgSign false');
  shell.exec('git config core.autocrlf false');
  fs.writeFileSync(
    'package.json',
    JSON.stringify({ name: 'changelog-reverts', version: '1.0.0' }),
    'utf-8',
  );
  shell.exec('git add -A');
  shell.exec('git commit -m "chore: initial commit"');
  shell.exec('git tag v1.0.0');
}

function commitFile(file, message) {
  fs.writeFileSync(file, message, 'utf-8');
  shell.exec('git add -A');
  shell.exec(`git commit -m "${message}"`);
}

function resetShell() {
  shell.cd('../');
  shell.rm('-rf', 'changelog-reverts-temp');
}

describe('reverted commits in the changelog', function () {
  afterEach(function () {
    resetShell();
  });

  it('omits a commit that was reverted in the same release', async function () {
    setupTempGitRepo();
    commitFile('fix.txt', 'fix: keep this fix');
    commitFile('feat.txt', 'feat: shiny reverted feature');
    shell.exec('git revert --no-edit HEAD');

    await exec();

    const content = fs.readFileSync('CHANGELOG.md', 'utf-8');
    expect(content).toContain('keep this fix');
    expect(content).not.toContain('shiny reverted feature');
    expect(content).not.toContain('### Features');
  });

  it('keeps a commit that was reverted and then re-applied', async function () {
    setupTempGitRepo();
    commitFile('flaky.txt', 'feat: flaky feature');
    shell.exec('git revert --no-edit HEAD');
    commitFile('flaky-again.txt', 'feat: flaky feature');

    await exec();

    const content = fs.readFileSync('CHANGELOG.md', 'utf-8');
    expect(content.match(/flaky feature/g)).toHaveLength(1);
  });
});
