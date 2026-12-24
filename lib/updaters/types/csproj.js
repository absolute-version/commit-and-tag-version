// Comments are matched too, so that a <Version> inside one is skipped
const versionOrComment = /<!--[\s\S]*?-->|<Version>(.*?)<\/Version>/g;

function findVersion(contents) {
  for (const match of contents.matchAll(versionOrComment)) {
    if (match[1] !== undefined) return match;
  }
  return null;
}

export function readVersion(contents) {
  const match = findVersion(contents);
  if (match === null) {
    throw new Error(
      'Failed to read the Version field in your csproj file - is it present?',
    );
  }
  return match[1];
}

export function writeVersion(contents, version) {
  const match = findVersion(contents);
  if (match === null) return contents;
  return (
    contents.slice(0, match.index) +
    `<Version>${version}</Version>` +
    contents.slice(match.index + match[0].length)
  );
}
