import { readVersion, writeVersion } from '../lib/updaters/types/python.js';

describe('Python updater', function () {
  describe.each([
    ['target-version', '[tool.ruff]\ntarget-version = "py312"\n'],
    ['required-version', '[tool.ruff]\nrequired-version = "0.14.0"\n'],
    ['python_version', '[tool.mypy]\npython_version = "3.12"\n'],
    ['minversion', '[tool.pytest.ini_options]\nminversion = "8.0"\n'],
  ])('with %s above the project version', function (_key, toolSection) {
    const contents = `${toolSection}\n[project]\nname = "test"\nversion = "1.0.0"\n`;

    it('reads the project version', function () {
      expect(readVersion(contents)).toEqual('1.0.0');
    });

    it('only bumps the project version', function () {
      expect(writeVersion(contents, '1.1.0')).toEqual(
        `${toolSection}\n[project]\nname = "test"\nversion = "1.1.0"\n`,
      );
    });
  });

  it.each([
    ['version', '[project]\nversion = "1.0.0"\n'],
    ['version without spaces', "[project]\nversion='1.0.0'\n"],
    ['a quoted key', '[project]\n"version" = "1.0.0"\n'],
    ['a dotted key', 'project.version = "1.0.0"\n'],
    ['an inline table', 'project = { name = "test", version = "1.0.0" }\n'],
    ['[tool.poetry]', '[tool.poetry]\nname = "test"\nversion = "1.0.0"\n'],
    [
      'CRLF line endings',
      '[project]\r\nname = "test"\r\nversion = "1.0.0"\r\n',
    ],
  ])('bumps %s', function (_name, contents) {
    expect(readVersion(contents)).toEqual('1.0.0');
    expect(writeVersion(contents, '1.1.0')).toEqual(
      contents.replace('1.0.0', '1.1.0'),
    );
  });

  it.each([
    ['an apostrophe in a comment', "version = '1.0.0' # don't edit\n"],
    ['quotes in a comment', 'version = "1.0.0" # also in "docs/conf.py"\n'],
    [
      'another key',
      'project = { name = "test", version = "1.0.0", license = "MIT" }\n',
    ],
    ['another argument', "setup(name='test', version='1.0.0', author='me')\n"],
  ])('ends the version before %s', function (_name, contents) {
    expect(readVersion(contents)).toEqual('1.0.0');
    expect(writeVersion(contents, '1.1.0')).toEqual(
      contents.replace('1.0.0', '1.1.0'),
    );
  });

  it.each([
    ['above the version', '# version = "0.9.0"\n', ''],
    ['indented above the version', '  # version = "0.9.0"\n', ''],
    ['after the version', '', ' # was 0.9.0'],
    ['below the version', '', '\n# version = "0.9.0"'],
  ])('ignores a commented out version %s', function (_name, before, after) {
    const contents = `[project]\n${before}version = "1.0.0"${after}\n`;

    expect(readVersion(contents)).toEqual('1.0.0');
    expect(writeVersion(contents, '1.1.0')).toEqual(
      contents.replace('1.0.0', '1.1.0'),
    );
  });

  it.each([
    ['a # in a string', 'setup(url="example.com/#a", version="1.0.0")\n'],
    [
      'a version in a string',
      'description = "Sets version = \'0.9.0\'"\nversion = "1.0.0"\n',
    ],
  ])('bumps the version after %s', function (_name, contents) {
    expect(readVersion(contents)).toEqual('1.0.0');
    expect(writeVersion(contents, '1.1.0')).toEqual(
      contents.replace('1.0.0', '1.1.0'),
    );
  });

  it('throws when the only version is commented out', function () {
    expect(() => readVersion('[project]\n# version = "0.9.0"\n')).toThrow(
      'Failed to read the version field in your python file - is it present?',
    );
  });
});
