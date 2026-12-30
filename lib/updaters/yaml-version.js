import { detectNewlineGraceful } from 'detect-newline';

const inlineScalars = ['PLAIN', 'QUOTE_SINGLE', 'QUOTE_DOUBLE'];

/**
 * Sets the version of a YAML file and leaves every other byte alone.
 * @param {string} contents the text of the file
 * @param {import('yaml').Document} document the parsed `contents`
 * @param {import('yaml').Document | import('yaml').YAMLMap} map the part of `document` with the `version` key
 * @param {string} version the new version
 * @return {string}
 */
export function setYamlVersion(contents, document, map, version) {
  const node = map.get('version', true);

  if (!document.errors.length && inlineScalars.includes(node?.type)) {
    const [start, end] = node.range;
    // `version:` without a value has no text to replace
    if (end > start) {
      const quote = node.type === 'PLAIN' ? '' : contents[start];
      return (
        contents.slice(0, start) +
        `${quote}${version}${quote}` +
        contents.slice(end)
      );
    }
  }

  // No text to replace (no version yet, a block scalar, an alias): write the
  // whole document again
  map.set('version', version);

  return document
    .toString({ lineWidth: 0 })
    .replace(/\r?\n/g, detectNewlineGraceful(contents));
}
