'use strict';

const reporters = {
  text: require('./text'),
  json: require('./json'),
  github: require('./github'),
};

function getReporter(name) {
  const reporter = reporters[name];
  if (!reporter) throw new Error(`unknown format: ${name}`);
  return reporter;
}

module.exports = { getReporter, formats: Object.keys(reporters) };
