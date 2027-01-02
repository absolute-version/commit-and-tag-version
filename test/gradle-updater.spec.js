import { readVersion, writeVersion } from '../lib/updaters/types/gradle.js';

describe('Gradle updater', function () {
  it.each([
    ['double quotes', 'version = "1.0.0"\n'],
    ['single quotes', "version = '1.0.0'\n"],
    ['no spaces', "version='1.0.0'\n"],
    ['an apostrophe in a comment', "version = '1.0.0' // don't edit\n"],
    ['quotes in a comment', 'version = "1.0.0" // also in "docs/conf.py"\n'],
    [
      'an appended suffix',
      'version = "1.0.0" + (if (isRelease) "" else "-SNAPSHOT")\n',
    ],
    ['CRLF line endings', 'group = "test"\r\nversion = "1.0.0"\r\n'],
  ])('only changes the version with %s', function (_name, contents) {
    expect(readVersion(contents)).toEqual('1.0.0');
    expect(writeVersion(contents, '1.1.0')).toEqual(
      contents.replace('1.0.0', '1.1.0'),
    );
  });

  it.each([
    ['quotes', '"1.0.0${if (isRelease) "" else "-SNAPSHOT"}"'],
    ['nested braces', '"1.0.0${if (isRelease) { "" } else { "-SNAPSHOT" }}"'],
    ['text after it', '"1.0.0-${System.getenv("BUILD")}-SNAPSHOT"'],
  ])('replaces a template with %s', function (_name, value) {
    const comment = '// see "app-${name}"\n';

    expect(writeVersion(`version = ${value} ${comment}`, '1.1.0')).toEqual(
      `version = "1.1.0" ${comment}`,
    );
  });
});
