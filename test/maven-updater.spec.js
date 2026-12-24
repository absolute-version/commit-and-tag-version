import { readVersion, writeVersion } from '../lib/updaters/types/maven.js';

const pom = (body) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<project xmlns="http://maven.apache.org/POM/4.0.0">\n${body}\n</project>\n`;

describe('Maven updater', function () {
  it.each([
    [
      'character references',
      pom(
        '  <version>1.0.0</version>\n  <name>Ren&#233;e &#xA9; &amp; co</name>',
      ),
    ],
    [
      'comments between repeated elements',
      pom(`  <version>1.0.0</version>
  <dependencies>
    <!-- logging -->
    <dependency><version>2.0.0</version></dependency>
    <!-- testing -->
    <dependency><version>3.0.0</version></dependency>
  </dependencies>`),
    ],
    [
      'other versions above the project version',
      pom(`  <!-- <version>0.9.0</version> -->
  <parent><version>2.0.0</version></parent>
  <build><plugins><plugin><version>3.0.0</version></plugin></plugins></build>
  <profiles><profile><version>4.0.0</version></profile></profiles>
  <description><![CDATA[<version>5.0.0</version>]]></description>
  <version>1.0.0</version>`),
    ],
    [
      'whitespace around the version',
      pom('  <version>\n    1.0.0\n  </version >'),
    ],
    [
      'CRLF line endings and a byte order mark',
      '\uFEFF' +
        pom('  <name>a</name>\n  <version>1.0.0</version>').replace(
          /\n/g,
          '\r\n',
        ),
    ],
    [
      'a property reference',
      pom(`  <version>\${revision}</version>
  <profiles><profile><properties><revision>2.0.0</revision></properties></profile></profiles>
  <properties>
    <!-- <revision>0.9.0</revision> -->
    <revision>1.0.0</revision>
  </properties>`),
    ],
  ])('only changes the version with %s', function (_name, contents) {
    expect(readVersion(contents)).toEqual('1.0.0');
    expect(writeVersion(contents, '1.1.0')).toEqual(
      contents.replace('1.0.0', '1.1.0'),
    );
  });

  it('does not take the version of the parent as the project version', function () {
    const contents = pom('  <parent><version>2.0.0</version></parent>');

    expect(() => writeVersion(contents, '1.1.0')).toThrow(
      'Failed to read the version field in your pom file - is it present?',
    );
  });
});
