import { XMLParser } from 'fast-xml-parser';

// Comments, CDATA sections, processing instructions and the DOCTYPE are matched
// first, so that nothing inside them is read as a tag.
const xmlMarkup =
  /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE(?:[^[>]|\[[\s\S]*?\])*>|<(\/?)([^\s/>!?][^\s/>]*)(?:[^>"']|"[^"]*"|'[^']*')*?(\/?)>/g;

function pomDocument(contents) {
  const parser = new XMLParser({
    // Preserve attributes on XML elements (fast-xml-parser strips them by default)
    ignoreAttributes: false,
    // Don't coerce element text to numbers/booleans (e.g. keep version "1.0" as a string)
    parseTagValue: false,
    // Don't coerce attribute values to numbers/booleans (e.g. keep port="8080" as a string)
    parseAttributeValue: false,
    // Preserve comments
    commentPropName: '#comment',
  });
  return parser.parse(contents);
}

function pomVersion(document) {
  const version = document?.project?.version;

  if (!version) {
    throw new Error(
      'Failed to read the version field in your pom file - is it present?',
    );
  }
  if (version.startsWith('${')) {
    const revisionMatcher = /^\${(?<property>[^}]+)}$/.exec(version);
    if (!revisionMatcher) {
      throw new Error(
        'Failed to read the version field in your pom file - unexpected invalid property reference',
      );
    }
    const revisionVersion = document.project.properties
      ? document.project.properties[revisionMatcher.groups.property]
      : null;
    if (!revisionVersion) {
      throw new Error(
        `Failed to read the ${revisionMatcher.groups.property} field in your pom file properties - is it present?`,
      );
    }
    return revisionVersion;
  }

  return version;
}

export function readVersion(contents) {
  const document = pomDocument(contents);
  return pomVersion(document);
}

// Replaces the text of the element at `path` and leaves every other byte alone.
function replaceElementText(contents, path, text) {
  const open = [];
  let start;

  for (const match of contents.matchAll(xmlMarkup)) {
    const [tag, closing, name, selfClosing] = match;
    if (!name || selfClosing) continue;

    const isTarget = () =>
      open.length === path.length && open.every((n, i) => n === path[i]);

    if (!closing) {
      open.push(name);
      if (isTarget()) start = match.index + tag.length;
    } else {
      if (isTarget()) {
        const old = contents.slice(start, match.index);
        return (
          contents.slice(0, start) +
          // keep the whitespace around the old value
          old.replace(/\S(?:[\s\S]*\S)?/, () => text) +
          contents.slice(match.index)
        );
      }
      open.pop();
    }
  }

  throw new Error(`Failed to find <${path.at(-1)}> in your pom file`);
}

export function writeVersion(contents, version) {
  const document = pomDocument(contents);
  // throws if there is no version that can be bumped
  pomVersion(document);

  const reference = /^\${(?<property>[^}]+)}$/.exec(document.project.version);
  const path = reference
    ? ['project', 'properties', reference.groups.property]
    : ['project', 'version'];

  return replaceElementText(contents, path, version);
}
