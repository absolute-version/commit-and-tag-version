import detectIndent from 'detect-indent';
import { detectNewline } from 'detect-newline';
import stringifyPackage from '../../stringify-package.js';

const BOM = '\uFEFF';

// `JSON.parse` rejects a leading byte order mark, which editors on Windows add.
function parse(contents) {
  return JSON.parse(contents.startsWith(BOM) ? contents.slice(1) : contents);
}

export function readVersion(contents) {
  return parse(contents).version;
}

export function writeVersion(contents, version) {
  const json = parse(contents);
  const indent = detectIndent(contents).indent;
  const newline = detectNewline(contents);
  json.version = version;

  if (json.packages && json.packages['']) {
    // package-lock v2 stores version there too
    json.packages[''].version = version;
  }

  const bom = contents.startsWith(BOM) ? BOM : '';
  return bom + stringifyPackage(json, indent, newline);
}

export function isPrivate(contents) {
  return parse(contents).private;
}
