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

vi.spyOn(console, 'info').mockImplementation(() => {});
vi.spyOn(console, 'warn').mockImplementation(() => {});

// command.js must be loaded AFTER shell.cd() changes CWD, because yargs.config()
// reads .versionrc at module load time. Use dynamic import with vi.resetModules().
async function exec() {
  vi.resetModules();
  const { default: cli } = await import('../command');
  const opt = cli.parse('commit-and-tag-version');
  opt.skip = { commit: true, tag: true };
  const { default: standardVersion } = await import('../index');
  return standardVersion(opt);
}

/**
 * Mock external conventional-changelog modules
 *
 * Mocks should be unregistered in test cleanup by calling unmock()
 *
 * bump?: 'major' | 'minor' | 'patch' | Error | (opt, parserOpts, cb) => { cb(err) | cb(null, { releaseType }) }
 * changelog?: string | Error | Array<string | Error | (opt) => string | null>
 * tags?: string[] | Error
 */
function mock({ bump, changelog, tags } = {}) {
  mockers.mockRecommendedBump({ bump });

  if (!Array.isArray(changelog)) changelog = [changelog];

  mockers.mockConventionalChangelog({ changelog });

  mockers.mockGitSemverTags({ tags });
}

function setupTestDirectory() {
  shell.rm('-rf', 'config-files-temp');
  shell.config.silent = true;
  shell.mkdir('config-files-temp');
  shell.cd('config-files-temp');
}

function resetShell() {
  shell.cd('../');
  shell.rm('-rf', 'config-files-temp');
}

describe('config files', function () {
  beforeEach(function () {
    setupTestDirectory();

    fs.writeFileSync(
      'package.json',
      JSON.stringify({ version: '1.0.0' }),
      'utf-8',
    );
  });

  afterEach(function () {
    resetShell();
    4;
  });

  it('reads config from .versionrc', async function () {
    const issueUrlFormat = 'http://www.foo.com/{{id}}';
    const changelog = ({ preset }) => preset.issueUrlFormat;

    mock({ bump: 'minor', changelog });
    fs.writeFileSync('.versionrc', JSON.stringify({ issueUrlFormat }), 'utf-8');

    await exec();
    const content = fs.readFileSync('CHANGELOG.md', 'utf-8');
    expect(content).toContain(issueUrlFormat);
  });

  it('reads config from .versionrc.json', async function () {
    const issueUrlFormat = 'http://www.foo.com/{{id}}';
    const changelog = ({ preset }) => preset.issueUrlFormat;
    mock({ bump: 'minor', changelog });
    fs.writeFileSync(
      '.versionrc.json',
      JSON.stringify({ issueUrlFormat }),
      'utf-8',
    );

    await exec();
    const content = fs.readFileSync('CHANGELOG.md', 'utf-8');
    expect(content).toContain(issueUrlFormat);
  });

  it('reads config from custom path', async function () {
    const issueUrlFormat = 'http://www.foo.com/{{id}}';
    const changelog = ({ preset }) => preset.issueUrlFormat;
    mock({ bump: 'minor', changelog });
    fs.mkdirSync('custom-folder');
    fs.writeFileSync(
      'custom-folder/.versionrc.json',
      JSON.stringify({ issueUrlFormat }),
      'utf-8',
    );

    // Override process.argv to simulate CLI arguments before `exec`.
    // This ensures yargs parses the custom config argument.
    const originalArgv = process.argv;
    process.argv = ['node', 'script.js', '-c', 'custom-folder/.versionrc.json'];

    await exec(['-c', 'custom-folder/.versionrc.json']);
    const content = fs.readFileSync('CHANGELOG.md', 'utf-8');
    expect(content).toContain(issueUrlFormat);

    // Restore original process.argv
    process.argv = originalArgv;
  });

  it('bumps `packageFiles` when no `bumpFiles` is configured', async function () {
    mock({ bump: 'minor' });
    fs.writeFileSync(
      '.versionrc',
      JSON.stringify({ packageFiles: ['pom.xml'] }),
      'utf-8',
    );
    fs.writeFileSync(
      'pom.xml',
      '<project><version>1.0.0</version></project>',
      'utf-8',
    );

    await exec();
    expect(fs.readFileSync('pom.xml', 'utf-8')).toContain(
      '<version>1.1.0</version>',
    );
    expect(JSON.parse(fs.readFileSync('package.json')).version).toBe('1.1.0');
  });

  it('bumps a file in both `packageFiles` and `bumpFiles` defaults once', async function () {
    mock({ bump: 'minor' });
    const info = vi.spyOn(console, 'info');
    info.mockClear();

    await exec();
    expect(
      info.mock.calls.filter(([message]) => message.includes('package.json')),
    ).toHaveLength(1);
  });

  it('evaluates a config-function from .versionrc.js', async function () {
    const issueUrlFormat = 'http://www.foo.com/{{id}}';
    const src = `module.exports = function() { return ${JSON.stringify({
      issueUrlFormat,
    })} }`;
    const changelog = ({ preset }) => preset.issueUrlFormat;
    mock({ bump: 'minor', changelog });
    fs.writeFileSync('.versionrc.js', src, 'utf-8');

    await exec();
    const content = fs.readFileSync('CHANGELOG.md', 'utf-8');
    expect(content).toContain(issueUrlFormat);
  });

  it('evaluates a config-object from .versionrc.js', async function () {
    const issueUrlFormat = 'http://www.foo.com/{{id}}';
    const src = `module.exports = ${JSON.stringify({ issueUrlFormat })}`;
    const changelog = ({ preset }) => preset.issueUrlFormat;
    mock({ bump: 'minor', changelog });
    fs.writeFileSync('.versionrc.js', src, 'utf-8');

    await exec();
    const content = fs.readFileSync('CHANGELOG.md', 'utf-8');
    expect(content).toContain(issueUrlFormat);
  });

  it('merges multiple config files via getConfiguration (later overrides earlier)', async function () {
    const issueUrlFormat = 'http://www.merged.com/{{id}}';
    const changelog = ({ preset }) => preset.issueUrlFormat;
    mock({ bump: 'minor', changelog });
    fs.mkdirSync('shared');
    fs.mkdirSync('pkg');
    fs.writeFileSync(
      'shared/.versionrc.json',
      JSON.stringify({
        issueUrlFormat: 'http://www.shared.com/{{id}}',
        skip: { tag: true },
      }),
      'utf-8',
    );
    fs.writeFileSync(
      'pkg/.versionrc.json',
      JSON.stringify({ issueUrlFormat }),
      'utf-8',
    );

    vi.resetModules();
    const { getConfiguration } = await import('../lib/configuration.js');
    const config = getConfiguration([
      'shared/.versionrc.json',
      'pkg/.versionrc.json',
    ]);
    const { default: standardVersion } = await import('../index');
    await standardVersion({
      ...config,
      skip: { commit: true, tag: true },
    });
    const content = fs.readFileSync('CHANGELOG.md', 'utf-8');
    expect(content).toContain(issueUrlFormat);
    expect(content).not.toContain('http://www.shared.com/{{id}}');
  });

  it('passes gitRawCommitsOpts through to ConventionalChangelog.commits (#197)', async function () {
    const format =
      '%B%n-hash-%n%H%n-gitTags-%n%d%n-committerDate-%n%ci%n-authorName-%n%an%n-authorEmail-%n%ae';
    let seenCommits;
    mock({
      bump: 'minor',
      changelog: ({ commits }) => {
        seenCommits = commits;
        return '## changelog\n';
      },
    });
    // Use `.versionrc` (not `.versionrc.js`) so findUp picks this file before
    // the repo-root `.versionrc` when walking from the temp directory.
    fs.writeFileSync(
      '.versionrc',
      JSON.stringify({ gitRawCommitsOpts: { format } }),
      'utf-8',
    );

    await exec();
    expect(seenCommits).toMatchObject({ format, merges: null });
  });
});
