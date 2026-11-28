import env from '../config/env.js';

function formatMessage(level, message, meta) {
  const timestamp = new Date().toISOString();
  const base = `[${timestamp}] [${level}] ${message}`;
  if (meta === undefined) return `${base}\n`;
  const serialized = meta instanceof Error ? meta.stack || meta.message : JSON.stringify(meta);
  return `${base} ${serialized}\n`;
}

const logger = {
  info(message, meta) {
    process.stdout.write(formatMessage('INFO', message, meta));
  },
  warn(message, meta) {
    process.stderr.write(formatMessage('WARN', message, meta));
  },
  error(message, meta) {
    process.stderr.write(formatMessage('ERROR', message, meta));
  },
  debug(message, meta) {
    if (env.nodeEnv !== 'production') {
      process.stdout.write(formatMessage('DEBUG', message, meta));
    }
  },
};

export default logger;
