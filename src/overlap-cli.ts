import {
  analyzeOverlapEvidence,
  EvidenceFormatError,
  parseOverlapEvidence,
} from "./overlap-evidence.js";

const maxBytes = 1024 * 1024;
const chunks: Buffer[] = [];
let size = 0;

try {
  for await (const chunk of process.stdin) {
    const buffer: Buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > maxBytes) throw new EvidenceFormatError("input exceeds 1 MiB");
    chunks.push(buffer);
  }
  let value: unknown;
  try {
    value = JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new EvidenceFormatError("input is not valid JSON");
  }
  const report = analyzeOverlapEvidence(parseOverlapEvidence(value));
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  process.exitCode = report.status === "overlap_observed" ? 0 : 1;
} catch (error) {
  if (error instanceof EvidenceFormatError) {
    process.stderr.write(`Invalid evidence: ${error.message}\n`);
  } else {
    process.stderr.write("Unable to read or analyze evidence.\n");
  }
  process.exitCode = 2;
}
