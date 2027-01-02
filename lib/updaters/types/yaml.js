import yaml from 'yaml';
import { setYamlVersion } from '../yaml-version.js';

export function readVersion(contents) {
  return yaml.parse(contents).version;
}

export function writeVersion(contents, version) {
  const document = yaml.parseDocument(contents);

  return setYamlVersion(contents, document, document, version);
}
