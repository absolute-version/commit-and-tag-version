import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { patchCoordinates } from '@mattbusel/throng-coordinates';
import checkpoint from './checkpoint.js';

// Dry runs skip release writes, so preview only edits that already exist.
export default async function previewEdits(args, stageAll) {
  let stdout;
  try {
    ({ stdout } = await promisify(execFile)(
      'git',
      [
        '--no-optional-locks',
        'diff',
        '--no-color',
        '--no-renames',
        '--no-ext-diff',
        '--no-textconv',
        '--numstat',
        '-z',
        '-U0',
        ...(stageAll ? [] : ['--cached']),
        'HEAD',
        '--',
      ],
      { timeout: 5000, maxBuffer: 1024 * 1024 },
    ));
  } catch (error) {
    // No usable HEAD, an oversized patch, or the read-only command timed out.
    if (
      error.code === 128 ||
      error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER' ||
      error.killed
    ) {
      return;
    }
    throw error;
  }

  const [stats, body] = stdout.split('\0\0');
  if (!body) return;
  const files = stats.split('\0');
  const patches = body.split(/^diff --git /m).slice(1);
  if (patches.length !== files.length) return;
  const locations = [];
  for (const [index, patch] of patches.entries()) {
    const file = files[index].replace(/^[^\t]+\t[^\t]+\t/, '');
    for (const row of patchCoordinates(patch)) {
      if (row.type === 'context') continue;
      const line = row.type === 'added' ? row.newLine : row.oldLine;
      const side = row.type === 'removed' ? ' (HEAD)' : '';
      locations.push(JSON.stringify(file) + ':' + line + side);
      break;
    }
    if (locations.length === 5) break;
  }
  if (locations.length > 0) {
    checkpoint(
      args,
      stageAll
        ? 'existing tracked edits (up to 5, excludes untracked files): %s'
        : 'existing staged edits (up to 5): %s',
      [locations.join(', ')],
    );
  }
}
