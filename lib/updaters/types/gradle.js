// ends at the first matching quote outside of a `${...}` template, whose
// expression can contain quotes and one level of nested braces
const versionRegex =
  /^(version\s*=\s*(['"]))([\d.](?:\$\{(?:[^{}]|\{[^{}]*\})*\}|(?!\$\{).)*?)\2/m;

export function readVersion(contents) {
  const matches = versionRegex.exec(contents);
  if (matches === null) {
    throw new Error(
      'Failed to read the version field in your gradle file - is it present?',
    );
  }

  return matches[3];
}

export function writeVersion(contents, version) {
  return contents.replace(versionRegex, (_match, start, quote) => {
    return `${start}${version}${quote}`;
  });
}
