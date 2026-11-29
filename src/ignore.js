'use strict';

// A small gitignore-style matcher.
//
// Supported syntax:
//   foo          matches a file or directory named "foo" at any depth
//   /foo         matches "foo" only at the root
//   foo/bar      patterns containing a slash are anchored to the root
//   dir/         trailing slash matches directories only
//   *  ?         wildcards that do not cross "/"
//   **           matches across directories ("**/x", "x/**", "a/**/b")
//   !pattern     re-includes something an earlier pattern excluded
//   # comment    lines starting with "#" and blank lines are ignored

function escapeRegex(ch) {
  return /[\\^$.*+?()[\]{}|]/.test(ch) ? `\\${ch}` : ch;
}

function globToRegexSource(glob) {
  let out = '';
  for (let i = 0; i < glob.length; i++) {
    const ch = glob[i];
    if (ch === '*') {
      if (glob[i + 1] === '*') {
        const atStart = i === 0 || glob[i - 1] === '/';
        const atEnd = i + 2 === glob.length || glob[i + 2] === '/';
        if (atStart && atEnd) {
          if (glob[i + 2] === '/') {
            out += '(?:.*/)?';
            i += 2;
          } else {
            out += '.*';
            i += 1;
          }
          continue;
        }
        out += '[^/]*';
        i += 1;
        continue;
      }
      out += '[^/]*';
    } else if (ch === '?') {
      out += '[^/]';
    } else if (ch === '\\' && i + 1 < glob.length) {
      out += escapeRegex(glob[++i]);
    } else {
      out += escapeRegex(ch);
    }
  }
  return out;
}

function compilePattern(raw) {
  let pattern = raw.replace(/\s+$/, '');
  if (!pattern || pattern.startsWith('#')) return null;

  let negate = false;
  if (pattern.startsWith('!')) {
    negate = true;
    pattern = pattern.slice(1);
  }

  let dirOnly = false;
  if (pattern.endsWith('/')) {
    dirOnly = true;
    pattern = pattern.replace(/\/+$/, '');
  }

  const anchored = pattern.includes('/');
  pattern = pattern.replace(/^\/+/, '');
  if (!pattern) return null;

  const prefix = anchored ? '^' : '^(?:.*/)?';
  const regex = new RegExp(`${prefix}${globToRegexSource(pattern)}$`);
  return { negate, dirOnly, regex, source: raw };
}

function createIgnore(patterns = []) {
  const rules = patterns.map(compilePattern).filter(Boolean);

  // Decides a single path, without looking at its parents.
  function matchesSelf(relPath, isDir) {
    let ignored = false;
    for (const rule of rules) {
      if (rule.dirOnly && !isDir) continue;
      if (rule.regex.test(relPath)) ignored = !rule.negate;
    }
    return ignored;
  }

  // A path is ignored if it, or any directory containing it, is ignored.
  function ignores(relPath, isDir = false) {
    const parts = relPath.split('/').filter((p) => p && p !== '.');
    for (let i = 1; i < parts.length; i++) {
      if (matchesSelf(parts.slice(0, i).join('/'), true)) return true;
    }
    return matchesSelf(parts.join('/'), isDir);
  }

  return { ignores, add: (more) => createIgnore([...patterns, ...more]), patterns };
}

module.exports = { createIgnore, globToRegexSource };
