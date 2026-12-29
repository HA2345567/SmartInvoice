// Ignore Prisma formatter alignment while preserving quoted defaults/mappings.
function normalizeSchema(value) {
  return value.replace(/"(?:\\.|[^"\\])*"|\s+/g, part => part.startsWith('"') ? part : '');
}
module.exports = {normalizeSchema};
