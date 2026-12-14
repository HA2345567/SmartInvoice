const MAX_INVOICE_NUMBER_LENGTH = 64;

function dateValue(value) {
  if (value instanceof Date) return value.getTime();
  if (typeof value !== 'string') return Number.POSITIVE_INFINITY;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : Number.POSITIVE_INFINITY;
}

/** Keep the earliest invoice's number and deterministically suffix the later records. */
function planInvoiceNumberRepairs(rows) {
  const groups = new Map();
  const reserved = new Map();
  for (const row of rows) {
    if (typeof row.userId !== 'string' || typeof row.invoiceNumber !== 'string' || typeof row.id !== 'string') {
      throw new TypeError('Invoice repair rows must include id, userId and invoiceNumber strings.');
    }
    let userNumbers = reserved.get(row.userId);
    if (!userNumbers) reserved.set(row.userId, userNumbers = new Set());
    userNumbers.add(row.invoiceNumber);
    const key = JSON.stringify([row.userId, row.invoiceNumber]);
    let group = groups.get(key);
    if (!group) groups.set(key, group = []);
    group.push(row);
  }

  const repairs = [];
  const duplicateGroups = [...groups.entries()]
    .filter(([, group]) => group.length > 1)
    .sort(([a], [b]) => a.localeCompare(b));
  for (const [key, group] of duplicateGroups) {
    const [userId, originalNumber] = JSON.parse(key);
    group.sort((a, b) => dateValue(a.createdAt) - dateValue(b.createdAt) || a.id.localeCompare(b.id));
    const used = reserved.get(userId);
    for (let index = 1; index < group.length; index++) {
      let ordinal = index + 1;
      let candidate;
      do {
        const suffix = `-${ordinal++}`;
        candidate = `${originalNumber.slice(0, MAX_INVOICE_NUMBER_LENGTH - suffix.length)}${suffix}`;
      } while (used.has(candidate));
      used.add(candidate);
      repairs.push({ id: group[index].id, userId, from: originalNumber, to: candidate });
    }
  }
  return { duplicateGroups: duplicateGroups.length, repairs };
}

module.exports = { planInvoiceNumberRepairs };
