'use strict';

const fs = require('node:fs');
const path = require('node:path');

// Directories that are never worth scanning.
const DEFAULT_IGNORES = ['.git/', '.hg/', '.svn/', 'node_modules/'];

class PathError extends Error {}

function toPosix(p) {
  return p.split(path.sep).join('/');
}

// Returns the sorted, de-duplicated list of files under `inputs`, relative to
// `root` and using "/" separators. Directories are walked recursively;
// symbolic links are skipped so that link cycles cannot hang the walk.
// Files named explicitly on the command line are always included.
function walk(root, inputs, { ignore } = {}) {
  const found = new Set();

  function visitDir(absDir) {
    let entries;
    try {
      entries = fs.readdirSync(absDir, { withFileTypes: true });
    } catch (err) {
      if (err.code === 'EACCES' || err.code === 'EPERM') return;
      throw err;
    }
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const abs = path.join(absDir, entry.name);
      const rel = toPosix(path.relative(root, abs));
      const isDir = entry.isDirectory();
      if (ignore && ignore.ignores(rel, isDir)) continue;
      if (isDir) visitDir(abs);
      else if (entry.isFile()) found.add(rel);
    }
  }

  for (const input of inputs) {
    const abs = path.resolve(root, input);
    let stat;
    try {
      stat = fs.statSync(abs);
    } catch (err) {
      if (err.code === 'ENOENT') throw new PathError(`no such file or directory: ${input}`);
      throw err;
    }
    if (stat.isDirectory()) {
      const rel = toPosix(path.relative(root, abs));
      if (rel && ignore && ignore.ignores(rel, true)) continue;
      visitDir(abs);
    } else if (stat.isFile()) {
      found.add(toPosix(path.relative(root, abs)));
    }
  }

  return [...found].sort();
}

module.exports = { walk, DEFAULT_IGNORES, PathError, toPosix };
