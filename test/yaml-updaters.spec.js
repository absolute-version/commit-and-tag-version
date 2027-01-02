import {
  readVersion as readOpenApiVersion,
  writeVersion as writeOpenApiVersion,
} from '../lib/updaters/types/openapi.js';
import {
  readVersion as readYamlVersion,
  writeVersion as writeYamlVersion,
} from '../lib/updaters/types/yaml.js';

const description = 'word '.repeat(30).trim();

describe('YAML updaters', function () {
  it('does not wrap long lines in YAML files', function () {
    const contents = `version: 1.2.3\ndescription: ${description}\n`;
    const expected = `version: 1.3.0\ndescription: ${description}\n`;

    expect(writeYamlVersion(contents, '1.3.0')).toEqual(expected);
  });

  it('does not wrap long lines in OpenAPI files', function () {
    const contents = `openapi: 3.0.3\ninfo:\n  title: Example\n  version: 1.2.3\n  description: ${description}\npaths: {}\n`;
    const expected = `openapi: 3.0.3\ninfo:\n  title: Example\n  version: 1.3.0\n  description: ${description}\npaths: {}\n`;

    expect(writeOpenApiVersion(contents, '1.3.0')).toEqual(expected);
  });

  it.each([
    [
      'aligned comments and values',
      "name:     example\nversion:  1.2.3   # keep in sync\nassets:   'a'   # images\n",
    ],
    [
      'blank lines and list indentation',
      'version: 1.2.3\n\n\nassets:\n- a.png\n-   b.png\n\n\nfonts:\n    - c.ttf\n\n',
    ],
    [
      'comments that are not indented like the next key',
      'version: 1.2.3\nflutter:\n#  assets:\n#    - a.png\n\n  uses-material-design: true\n',
    ],
    ['single quotes', "version: '1.2.3'\nlist: [a,b]\n"],
    ['double quotes', 'version: "1.2.3"\nmap: {a: 1}\n'],
    ['an anchor', 'version: &version 1.2.3\nappVersion:  *version\n'],
    ['other versions', 'sdk:\n    version: 2.0.0\nversion: 1.2.3\n'],
    ['CRLF line endings', '# a\r\nversion: 1.2.3\r\nb:   1\r\n'],
    ['a byte order mark', '\uFEFFname: "é😀"\nversion: 1.2.3\n'],
    ['no line ending', 'version: 1.2.3'],
  ])(
    'only changes the version of YAML files with %s',
    function (_name, contents) {
      expect(readYamlVersion(contents)).toEqual('1.2.3');
      expect(writeYamlVersion(contents, '1.3.0')).toEqual(
        contents.replace('1.2.3', '1.3.0'),
      );
    },
  );

  it('only changes the version of OpenAPI files', function () {
    const contents = `openapi: "3.0.3"
info:
    version: "1.2.3"   # API version
    title: 'Example'

servers:
- url: https://example.com/v1.2


paths:
  /pets:
    get:
      tags: [pets]
      parameters: [ {name: id, in: query} ]
`;

    expect(readOpenApiVersion(contents)).toEqual('1.2.3');
    expect(writeOpenApiVersion(contents, '1.3.0')).toEqual(
      contents.replace('1.2.3', '1.3.0'),
    );
  });

  it.each([
    ['no version', 'name: a\n', 'name: a\nversion: 1.3.0\n'],
    [
      'an empty version',
      'version: # none yet\nname: a\n',
      'version: 1.3.0 # none yet\nname: a\n',
    ],
    [
      'a block scalar',
      'version: >-\n  1.2.3\nname: a\n',
      'version: >-\n  1.3.0\nname: a\n',
    ],
    [
      'an alias',
      'app: &v 1.2.3\nversion: *v\n',
      'app: &v 1.2.3\nversion: 1.3.0\n',
    ],
  ])(
    'sets the version of YAML files with %s',
    function (_name, contents, expected) {
      expect(writeYamlVersion(contents, '1.3.0')).toEqual(expected);
    },
  );

  it('does not write a YAML file with more than one document', function () {
    expect(() =>
      writeYamlVersion('version: 1.2.3\n---\nversion: 2.0.0\n', '1.3.0'),
    ).toThrow('Document with errors cannot be stringified');
  });
});
