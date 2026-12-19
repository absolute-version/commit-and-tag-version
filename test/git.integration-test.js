import shell from 'shelljs';
import fs from 'fs';

const mockers = vi.hoisted(() => require('./mocks/vitest-mocks').setup());
vi.mock('conventional-changelog', () => mockers.conventionalChangelogModule());
vi.mock('conventional-recommended-bump', async (importOriginal) =>
  mockers.conventionalRecommendedBumpModule(
    await importOriginal(),
    await import('@conventional-changelog/git-client'),
  ),
);
vi.mock('@conventional-changelog/git-client', async (importOriginal) =>
  mockers.gitClientModule(await importOriginal()),
);

const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
const consoleInfoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});

async function exec(opt = '') {
  vi.resetModules();
  const { default: cli } = await import('../command');
  if (typeof opt === 'string') {
    opt = cli.parse(`commit-and-tag-version ${opt}`);
  }
  const { default: standardVersion } = await import('../index');
  return standardVersion(opt);
}

function writePackageJson(version, option) {
  const pkg = Object.assign({}, option, { version });
  fs.writeFileSync('package.json', JSON.stringify(pkg), 'utf-8');
}

function getPackageVersion() {
  return JSON.parse(fs.readFileSync('package.json', 'utf-8')).version;
}

/**
 * Mock external conventional-changelog modules
 *
 * bump: 'major' | 'minor' | 'patch' | Error | (opt, parserOpts, cb) => { cb(err) | cb(null, { releaseType }) }
 * changelog?: string | Error | Array<string | Error | (opt) => string | null>
 * tags?: string[] | Error
 */
function mock({ bump, changelog, tags }) {
  if (bump === undefined) throw new Error('bump must be defined for mock()');

  mockers.mockRecommendedBump({ bump });

  if (!Array.isArray(changelog)) changelog = [changelog];
  mockers.mockConventionalChangelog({ changelog });

  mockers.mockGitSemverTags({ tags });
}

function getLog(expectedLog, spy = consoleInfoSpy) {
  const consoleInfoLogs = spy.mock.calls.map((args) => args[0]);
  return consoleInfoLogs.find((log) => log.includes(expectedLog));
}

function verifyLogPrinted(expectedLog, spy = consoleInfoSpy) {
  const logType = spy === consoleInfoSpy ? 'info' : 'error';
  const desiredLog = getLog(expectedLog, spy);
  if (desiredLog) {
    expect(desiredLog).toMatch(expectedLog);
  } else {
    expect(`no ${logType} Log printed matching`).toMatch(expectedLog);
  }
}

function verifyLogNotPrinted(expectedLog, spy = consoleInfoSpy) {
  const desiredLog = getLog(expectedLog, spy);
  expect(desiredLog).toBeUndefined();
}

function clearCapturedSpyCalls() {
  consoleInfoSpy.mockClear();
  consoleWarnSpy.mockClear();
}

function resetShell() {
  shell.cd('../');
  shell.rm('-rf', 'git-repo-temp');
}

function setupTempGitRepo() {
  shell.rm('-rf', 'git-repo-temp');
  shell.config.silent = true;
  shell.mkdir('git-repo-temp');
  shell.cd('git-repo-temp');
  shell.exec('git init');
  shell.exec('git config commit.gpgSign false');
  shell.exec('git config core.autocrlf false');
  shell.exec('git commit --allow-empty -m"root-commit"');
}

describe('git', function () {
  function setup() {
    setupTempGitRepo();
    writePackageJson('1.0.0');
  }

  function reset() {
    resetShell();

    clearCapturedSpyCalls();
  }

  beforeEach(function () {
    setup();
  });

  afterEach(function () {
    reset();
  });

  describe('tagPrefix', function () {
    beforeEach(function () {
      setup();
    });

    afterEach(function () {
      reset();
    });

    // TODO: Use unmocked git-semver-tags and stage a git environment
    it('will add prefix onto tag based on version from package', async function () {
      writePackageJson('1.2.0');
      mock({ bump: 'minor', tags: ['p-v1.2.0'] });
      await exec('--tag-prefix p-v');
      expect(shell.exec('git tag').stdout).toMatch(/p-v1\.3\.0/);
    });

    it('will add prefix onto tag via when gitTagFallback is true and no package [cli]', async function () {
      shell.rm('package.json');
      mock({
        bump: 'minor',
        tags: ['android/production/v1.2.0', 'android/production/v1.0.0'],
      });
      await exec('--tag-prefix android/production/v');
      expect(shell.exec('git tag').stdout).toMatch(
        /android\/production\/v1\.3\.0/,
      );
    });

    it('will add prefix onto tag via when gitTagFallback is true and no package [options]', async function () {
      mock({
        bump: 'minor',
        tags: ['android/production/v1.2.0', 'android/production/v1.0.0'],
      });
      await exec({ tagPrefix: 'android/production/v', packageFiles: [] });
      expect(shell.exec('git tag').stdout).toMatch(
        /android\/production\/v1\.3\.0/,
      );
    });
  });

  it('formats the commit and tag messages appropriately', async function () {
    mock({ bump: 'minor', tags: ['v1.0.0'] });
    await exec({});
    // check last commit message
    expect(shell.exec('git log --oneline -n1').stdout).toMatch(
      /chore\(release\): 1\.1\.0/,
    );
    // check annotated tag message
    expect(shell.exec('git tag -l -n1 v1.1.0').stdout).toMatch(
      /chore\(release\): 1\.1\.0/,
    );
  });

  it('formats the tag if --first-release is true', async function () {
    writePackageJson('1.0.1');
    mock({ bump: 'minor' });
    await exec('--first-release');
    expect(shell.exec('git tag').stdout).toMatch(/1\.0\.1/);
  });

  it('commits all staged files', async function () {
    fs.writeFileSync(
      'CHANGELOG.md',
      'legacy header format<a name="1.0.0">\n',
      'utf-8',
    );
    fs.writeFileSync('STUFF.md', 'stuff\n', 'utf-8');
    shell.exec('git add STUFF.md');

    mock({ bump: 'patch', changelog: 'release 1.0.1\n', tags: ['v1.0.0'] });
    await exec('--commit-all');
    const status = shell.exec('git status --porcelain').stdout; // see http://unix.stackexchange.com/questions/155046/determine-if-git-working-directory-is-clean-from-a-script
    expect(status).toEqual('');
    expect(status).not.toMatch(/STUFF.md/);

    const content = fs.readFileSync('CHANGELOG.md', 'utf-8');
    expect(content).toMatch(/1\.0\.1/);
    expect(content).not.toMatch(/legacy header format/);
  });

  describe('--stage-all', function () {
    beforeEach(function () {
      fs.writeFileSync('TRACKED.md', 'tracked\n', 'utf-8');
      fs.writeFileSync('REMOVED.md', 'removed\n', 'utf-8');
      shell.exec('git add package.json TRACKED.md REMOVED.md');
      shell.exec('git commit -m "chore: add files"');
      fs.writeFileSync('TRACKED.md', 'tracked and modified\n', 'utf-8');
      fs.rmSync('REMOVED.md');
      fs.writeFileSync('UNTRACKED.md', 'untracked\n', 'utf-8');
    });

    function filesInReleaseCommit() {
      return shell
        .exec('git show --name-status --format= HEAD')
        .stdout.trim()
        .split('\n');
    }

    it('stages and commits every change in the working tree', async function () {
      mock({ bump: 'patch', changelog: 'release 1.0.1\n', tags: ['v1.0.0'] });
      await exec('--stage-all');

      expect(shell.exec('git status --porcelain').stdout).toEqual('');
      expect(filesInReleaseCommit()).toEqual(
        expect.arrayContaining([
          'M\tTRACKED.md',
          'D\tREMOVED.md',
          'A\tUNTRACKED.md',
          'M\tpackage.json',
          'A\tCHANGELOG.md',
        ]),
      );
      expect(shell.exec('git log --oneline -n1').stdout).toMatch(
        /chore\(release\): 1\.0\.1/,
      );
      verifyLogPrinted('all changed files');
    });

    it('can be set as stageAll in a configuration file', async function () {
      fs.writeFileSync(
        '.versionrc.json',
        JSON.stringify({ stageAll: true }),
        'utf-8',
      );
      mock({ bump: 'patch', changelog: 'release 1.0.1\n', tags: ['v1.0.0'] });
      await exec('');

      expect(shell.exec('git status --porcelain').stdout).toEqual('');
      expect(filesInReleaseCommit()).toEqual(
        expect.arrayContaining(['M\tTRACKED.md', 'A\tUNTRACKED.md']),
      );
    });

    it('stages nothing extra when stageAll in a configuration file is not true', async function () {
      fs.writeFileSync(
        '.versionrc.json',
        JSON.stringify({ stageAll: [] }),
        'utf-8',
      );
      mock({ bump: 'patch', changelog: 'release 1.0.1\n', tags: ['v1.0.0'] });
      await exec('');

      expect(filesInReleaseCommit().sort()).toEqual([
        'A\tCHANGELOG.md',
        'M\tpackage.json',
      ]);
      expect(shell.exec('git diff --cached --name-only').stdout).toEqual('');
      verifyLogNotPrinted('all changed files');
    });

    it('commits the changes when the bump and changelog are skipped', async function () {
      mock({ bump: 'patch', tags: ['v1.0.0'] });
      await exec('--stage-all --skip.bump --skip.changelog');

      expect(shell.exec('git status --porcelain').stdout).toEqual('');
      expect(filesInReleaseCommit().sort()).toEqual([
        'A\tUNTRACKED.md',
        'D\tREMOVED.md',
        'M\tTRACKED.md',
      ]);
      verifyLogPrinted('all changed files');
      verifyLogNotPrinted('%s');
    });

    it('leaves unstaged changes out of the commit without it', async function () {
      mock({ bump: 'patch', changelog: 'release 1.0.1\n', tags: ['v1.0.0'] });
      await exec('--commit-all');

      expect(filesInReleaseCommit().sort()).toEqual([
        'A\tCHANGELOG.md',
        'M\tpackage.json',
      ]);
      verifyLogNotPrinted('all changed files');
    });

    it('previews only staged edits with --commit-all', async function () {
      mock({ bump: 'patch', changelog: 'release 1.0.1\n', tags: ['v1.0.0'] });
      shell.exec('git add TRACKED.md');
      await exec('--commit-all --dry-run');
      verifyLogPrinted('existing staged edits');
      verifyLogPrinted('TRACKED.md');
      verifyLogNotPrinted('REMOVED.md');
      expect(shell.exec('git diff --cached --name-only').stdout.trim()).toBe(
        'TRACKED.md',
      );
    });

    it('stages nothing in dry-run mode', async function () {
      mock({ bump: 'patch', changelog: 'release 1.0.1\n', tags: ['v1.0.0'] });
      await exec('--stage-all --dry-run');
      verifyLogPrinted('existing tracked edits');
      verifyLogPrinted('REMOVED.md');
      verifyLogPrinted('TRACKED.md');
      verifyLogNotPrinted('UNTRACKED.md');
      verifyLogNotPrinted('tracked and modified');

      expect(shell.exec('git diff --cached --name-only').stdout).toEqual('');
      expect(shell.exec('git log --oneline -n1').stdout).toMatch(
        /chore: add files/,
      );
    });
  });

  it('does not run git hooks if the --no-verify flag is passed', async function () {
    fs.writeFileSync(
      '.git/hooks/pre-commit',
      '#!/bin/sh\necho "precommit ran"\nexit 1',
      'utf-8',
    );
    fs.chmodSync('.git/hooks/pre-commit', '755');

    mock({ bump: 'minor' });
    await exec('--no-verify');
    await exec('-n');
  });

  it('replaces tags if version not bumped', async function () {
    mock({ bump: 'minor', tags: ['v1.0.0'] });
    await exec({});
    expect(shell.exec('git describe').stdout).toMatch(/v1\.1\.0/);
    await exec('--tag-force --skip.bump');
    expect(shell.exec('git describe').stdout).toMatch(/v1\.1\.0/);
  });

  it('uses an explicit releaseAs version when the bump is skipped', async function () {
    mock({ bump: 'minor' });
    await exec('--skip.bump --release-as 1.5.0');
    expect(getPackageVersion()).toEqual('1.0.0');
    expect(shell.exec('git describe').stdout).toMatch(/v1\.5\.0/);
    expect(shell.exec('git log --oneline -n1').stdout).toMatch(
      /chore\(release\): 1\.5\.0/,
    );
  });

  it('allows the commit phase to be skipped', async function () {
    const changelogContent = 'legacy header format<a name="1.0.0">\n';
    writePackageJson('1.0.0');
    fs.writeFileSync('CHANGELOG.md', changelogContent, 'utf-8');

    mock({ bump: 'minor', changelog: 'new feature\n' });
    await exec('--skip.commit true');
    expect(getPackageVersion()).toEqual('1.1.0');
    const content = fs.readFileSync('CHANGELOG.md', 'utf-8');
    expect(content).toMatch(/new feature/);
    expect(shell.exec('git log --oneline -n1').stdout).toMatch(/root-commit/);
  });

  it('dry-run skips all non-idempotent steps', async function () {
    shell.exec('git tag -a v1.0.0 -m "my awesome first release"');
    mock({
      bump: 'minor',
      changelog: '### Features\n',
      tags: ['v1.0.0'],
    });
    await exec('--dry-run');
    verifyLogPrinted('### Features');

    expect(shell.exec('git log --oneline -n1').stdout).toMatch(/root-commit/);
    expect(shell.exec('git tag').stdout).toMatch(/1\.0\.0/);
    expect(getPackageVersion()).toEqual('1.0.0');
  });

  it('works fine without specifying a tag id when prereleasing', async function () {
    writePackageJson('1.0.0');
    fs.writeFileSync(
      'CHANGELOG.md',
      'legacy header format<a name="1.0.0">\n',
      'utf-8',
    );
    mock({ bump: 'minor' });
    await exec('--prerelease');
    expect(getPackageVersion()).toEqual('1.1.0-0');
  });

  it('increments unnamed prerelease number when unnamed prerelease tag already exists', async function () {
    writePackageJson('1.2.3');
    // Existing unnamed prerelease tag 1.2.3-0 exists
    mock({ bump: 'patch', tags: ['v1.2.3-0'] });
    await exec('--prerelease');
    expect(getPackageVersion()).toEqual('1.2.4-0');
    // Now start from a prerelease of same base to trigger unnamed collision
    writePackageJson('1.2.3-0');
    mock({ bump: 'patch', tags: ['v1.2.3-0'] });
    await exec('--prerelease');
    expect(getPackageVersion()).toEqual('1.2.3-1');
  });

  it('increments unnamed prerelease number with gitTagFallback when unnamed prerelease tag already exists', async function () {
    shell.rm('package.json');
    mock({ bump: 'patch', tags: ['v1.2.3-0'] });
    await exec({ packageFiles: [], gitTagFallback: true, prerelease: '' });
    const output = shell.exec('git tag').stdout;
    expect(output).toMatch(/v1\.2\.3-1/);
  });

  it('increments prerelease number when same prerelease tag already exists', async function () {
    writePackageJson('1.4.3-abc.0');
    // Simulate existing tags where v1.4.3-xyz.0 already exists from git history
    mock({ bump: 'patch', tags: ['v1.4.3-xyz.0'] });
    await exec('--prerelease xyz');
    // Base remains 1.4.3 when switching prerelease channel mid-cycle; must bump numeric suffix to avoid tag collision
    expect(getPackageVersion()).toEqual('1.4.3-xyz.1');
  });

  it('increments prerelease number with gitTagFallback when same prerelease tag already exists', async function () {
    // Setup without package.json and with existing tags only
    shell.rm('package.json');
    mock({ bump: 'patch', tags: ['v1.4.3-xyz.0'] });
    await exec({ packageFiles: [], gitTagFallback: true, prerelease: 'xyz' });
    const output = shell.exec('git tag').stdout;
    expect(output).toMatch(/v1\.4\.3-xyz\.1/);
  });

  describe('gitTagFallback', function () {
    beforeEach(function () {
      setup();
    });

    afterEach(function () {
      reset();
    });

    it('defaults to 1.0.0 if no tags in git history', async function () {
      shell.rm('package.json');
      mock({ bump: 'minor' });
      await exec({});
      const output = shell.exec('git tag');
      expect(output.stdout).toContain('v1.1.0');
    });

    it('bases version on greatest version tag, if tags are found', async function () {
      shell.rm('package.json');
      mock({ bump: 'minor', tags: ['v3.9.0', 'v5.0.0', 'v3.0.0'] });
      await exec({});
      const output = shell.exec('git tag');
      expect(output.stdout).toContain('v5.1.0');
    });

    it('uses only relevant prerelease tags', async function () {
      shell.rm('package.json');
      mock({ bump: 'minor', tags: ['v1.1.0-b.0', 'v1.1.0-a.0', 'v1.0.0-b.0'] });
      await exec('--prerelease a');
      const output = shell.exec('git tag');
      expect(output.stdout).toContain('1.1.0-a.1');
    });
  });

  describe('Run ... to publish', function () {
    beforeEach(function () {
      setup();
    });

    afterEach(function () {
      reset();
    });

    it('does normally display `npm publish`', async function () {
      mock({ bump: 'patch' });
      await exec('');
      verifyLogPrinted('npm publish');
    });

    it('can display publish hints with custom npm client name', async function () {
      mock({ bump: 'patch' });
      await exec('--npmPublishHint "yarn publish"');
      verifyLogPrinted('yarn publish');
    });

    it('does not display `npm publish` if the package is private', async function () {
      writePackageJson('1.0.0', { private: true });
      mock({ bump: 'patch' });
      await exec('');
      verifyLogNotPrinted('npm publish');
    });

    it('does not display `npm publish` if there is no package.json', async function () {
      shell.rm('package.json');
      mock({ bump: 'patch' });
      await exec('');
      verifyLogNotPrinted('npm publish');
    });

    it('does not display `all staged files` without the --commit-all flag', async function () {
      mock({ bump: 'patch' });
      await exec('');
      verifyLogNotPrinted('all staged files');
    });

    it('does display `all staged files` if the --commit-all flag is passed', async function () {
      mock({ bump: 'patch' });
      await exec('--commit-all');
      verifyLogPrinted('all staged files');
    });

    it('advises use of --tag prerelease for publishing to npm', async function () {
      writePackageJson('1.0.0');
      fs.writeFileSync(
        'CHANGELOG.md',
        'legacy header format<a name="1.0.0">\n',
        'utf-8',
      );

      mock({ bump: 'patch' });
      await exec('--prerelease');
      verifyLogPrinted('--tag prerelease');
    });

    it('advises use of --tag alpha for publishing to npm when tagging alpha', async function () {
      writePackageJson('1.0.0');
      fs.writeFileSync(
        'CHANGELOG.md',
        'legacy header format<a name="1.0.0">\n',
        'utf-8',
      );

      mock({ bump: 'patch' });
      await exec('--prerelease alpha');
      verifyLogPrinted('--tag alpha');
    });

    it('does not advise use of --tag prerelease for private modules', async function () {
      writePackageJson('1.0.0', { private: true });
      fs.writeFileSync(
        'CHANGELOG.md',
        'legacy header format<a name="1.0.0">\n',
        'utf-8',
      );

      mock({ bump: 'minor' });
      await exec('--prerelease');
      verifyLogNotPrinted('--tag prerelease');
    });
  });
});
