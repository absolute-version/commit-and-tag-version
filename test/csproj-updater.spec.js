import { readVersion, writeVersion } from '../lib/updaters/types/csproj.js';

describe('csproj updater', function () {
  it.each([
    ['above the version', '<!-- <Version>0.9.0</Version> -->\n', ''],
    ['on several lines', '<!--\n  <Version>0.9.0</Version>\n-->\n', ''],
    ['on the same line', '<!-- <Version>0.9.0</Version> --> ', ''],
    ['after the version', '', ' <!-- <Version>0.9.0</Version> -->'],
  ])('ignores a commented out version %s', function (_name, before, after) {
    const contents = `<Project>\n${before}<Version>1.0.0</Version>${after}\n</Project>\n`;

    expect(readVersion(contents)).toEqual('1.0.0');
    expect(writeVersion(contents, '1.1.0')).toEqual(
      contents.replace('1.0.0', '1.1.0'),
    );
  });

  it('throws when the only version is commented out', function () {
    expect(() =>
      readVersion('<Project><!-- <Version>0.9.0</Version> --></Project>'),
    ).toThrow(
      'Failed to read the Version field in your csproj file - is it present?',
    );
  });
});
