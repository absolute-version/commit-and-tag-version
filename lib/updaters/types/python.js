// Strings and comments are matched too, so that a version inside one is skipped.
// The lookbehind skips keys like `target-version`, `python_version` and `minversion`
const versionStringOrComment =
  /((?<![\w-])["']?version[" ]*=[ ]*(["']))(.*?)\2|"(?:[^"\\\n]|\\.)*"|'[^'\n]*'|#.*/gi;

function findVersion(contents) {
  for (const match of contents.matchAll(versionStringOrComment)) {
    if (match[3] !== undefined) return match;
  }
  return null;
}

export function readVersion(contents) {
  const match = findVersion(contents);
  if (match === null) {
    throw new Error(
      'Failed to read the version field in your python file - is it present?',
    );
  }
  return match[3];
}

export function writeVersion(contents, version) {
  const match = findVersion(contents);
  if (match === null) return contents;
  const start = match.index + match[1].length;
  return (
    contents.slice(0, start) + version + contents.slice(start + match[3].length)
  );
}
