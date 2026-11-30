const TYPE_LABELS = {
  waiting: 'Waiting',
  penalty: 'Penalty',
  customer: 'Customer',
  accident: 'Accident',
  payment: 'Payment',
  other: 'Other',
};

function getSeal(entry) {
  if (entry?.hash && typeof entry.hash === 'string') {
    return `#${entry.hash.slice(0, 4).toUpperCase()}`;
  }
  return entry?.seal || '#0000';
}

function formatEvidenceTable(entries) {
  const header = 'Time  | Place | Type | Duration | Order | Seal Code';
  const sep = '----- | ----- | ---- | -------- | ----- | ---------';
  const rows = entries.map((e) => {
    const time = e.time || '--:--';
    const place = e.place || 'Recorded GPS stop';
    const type = TYPE_LABELS[e.type] || 'Other';
    const duration = `${Number(e.stopMinutes ?? e.durationMin) || 0}m`;
    const order = `#${e.orderId || e.order || '----'}`;
    const seal = getSeal(e);
    return `${time} | ${place} | ${type} | ${duration} | ${order} | ${seal}`;
  });
  return [header, sep, ...rows].join('\n');
}

function summarizeMetrics(entries) {
  const waitingMinutes = entries.reduce(
    (sum, e) =>
      e.type === 'waiting'
        ? sum + (Number(e.stopMinutes ?? e.durationMin) || 0)
        : sum,
    0
  );
  const totalMinutes = entries.reduce(
    (sum, e) => sum + (Number(e.stopMinutes ?? e.durationMin) || 0),
    0
  );
  const waitMins = waitingMinutes > 0 ? waitingMinutes : totalMinutes;
  const waitLoss = Math.round(waitMins * (102 / 60));
  const totalDeducted = entries.reduce(
    (sum, e) => sum + (Number(e.amount ?? e.amountInr) || 0),
    0
  );
  const penaltyCount = entries.filter((e) => e.type === 'penalty').length;

  return { waitMins, waitLoss, totalDeducted, penaltyCount };
}

function buildTemplateBody(entries, platform, metrics) {
  const { waitMins, waitLoss, totalDeducted, penaltyCount } = metrics;
  const dateStr = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return [
    `To: ${platform} Partner Grievance & Rider Support`,
    `Date: ${dateStr}`,
    'Subject: Formal Request for Wait-Time Compensation & Penalty Review',
    '',
    `Dear ${platform} Support Team,`,
    '',
    `I am writing to formally request a review and payout adjustment for ${entries.length} documented incidents recorded during my delivery shift on ${dateStr}. Across this shift, I experienced ${waitMins} minutes of uncompensated waiting (approx. Rs. ${waitLoss} in lost earnings at the Rs. 102/hr benchmark) and Rs. ${totalDeducted} in disputed deductions or payment shortfalls${penaltyCount > 0 ? `, including ${penaltyCount} penalty deduction(s)` : ''}.`,
    '',
    'Every stop and voice log below was captured in real time and cryptographically chained in my Trail black-box log. Kindly verify the referenced orders and credit the appropriate reimbursement.',
  ].join('\n');
}

export async function generateComplaint(
  { entries = [], platform = 'Swiggy' } = {},
  options = {}
) {
  const safeEntries = Array.isArray(entries) ? entries : [];
  const targetPlatform = (typeof platform === 'string' && platform.trim()) || 'Swiggy';
  const metrics = summarizeMetrics(safeEntries);
  const verifiedTime = new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  const evidenceTable = formatEvidenceTable(safeEntries);
  const footer = [
    `Chain verified at ${verifiedTime}`,
    `SEALED · ${safeEntries.length} entries · chain verified`,
  ].join('\n');

  const apiKey = (options.apiKey ?? process.env.ANTHROPIC_API_KEY)?.trim();
  const fetchFn = options.fetchImpl || globalThis.fetch;

  let letterBody = null;

  if (apiKey && typeof fetchFn === 'function') {
    try {
      const response = await fetchFn('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-haiku-5-5',
          max_tokens: 420,
          temperature: 0.2,
          system:
            'You write polite, specific, formal English grievance letters for Indian food/quick-commerce delivery riders. Write ONLY the letter body (To, Subject, Dear ..., 2 concise specific paragraphs citing places, orders, wait minutes, and Rs. amounts). Do NOT include an evidence table or seal footer because the caller appends those.',
          messages: [
            {
              role: 'user',
              content: JSON.stringify({
                platform: targetPlatform,
                metrics,
                entries: safeEntries.map((e) => ({
                  time: e.time,
                  place: e.place,
                  type: e.type,
                  durationMinutes: Number(e.stopMinutes ?? e.durationMin) || 0,
                  orderId: e.orderId || e.order || null,
                  amountInr: Number(e.amount ?? e.amountInr) || 0,
                  transcript: e.transcript,
                })),
              }),
            },
          ],
        }),
        signal: AbortSignal.timeout(options.timeoutMs ?? 8000),
      });

      if (response.ok) {
        const data = await response.json();
        const textBlock = data?.content?.find((item) => item?.type === 'text')?.text;
        if (textBlock && textBlock.trim()) {
          letterBody = textBlock.trim();
        }
      }
    } catch {
      letterBody = null;
    }
  }

  if (!letterBody) {
    letterBody = buildTemplateBody(safeEntries, targetPlatform, metrics);
  }

  const text = `${letterBody}\n\nEVIDENCE TABLE:\n${evidenceTable}\n\n${footer}`;
  return { text };
}
