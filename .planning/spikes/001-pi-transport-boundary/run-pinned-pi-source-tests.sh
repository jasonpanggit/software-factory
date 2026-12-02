#!/bin/sh
set -eu

commit=c61040c273f36951e1df3fdd4338d6fc41239427
base="https://raw.githubusercontent.com/earendil-works/pi/$commit/packages/ai/src"
tmp="$(mktemp -d "${TMPDIR:-/tmp}/pi-source-spike.XXXXXX")"
trap 'rm -rf "$tmp"' EXIT

mkdir -p \
	"$tmp/src/auth/oauth" \
	"$tmp/src/providers/data" \
	"$tmp/src/utils"

fetch_source() {
	curl --fail --silent --show-error --location "$base/$1" --output "$tmp/src/$1"
}

fetch_source auth/oauth/github-copilot.ts
fetch_source auth/oauth/device-code.ts
fetch_source auth/oauth/trusted-url.ts
fetch_source model-catalog.ts
fetch_source providers/github-copilot.models.ts
fetch_source types.ts
fetch_source utils/sleep.ts
fetch_source utils/headers.ts
fetch_source utils/provider-retry.ts

cat >"$tmp/package.json" <<'EOF'
{"type":"module"}
EOF

cat >"$tmp/src/providers/data/github-copilot.json" <<'EOF'
{
  "synthetic": {
    "chat:synthetic-model": {
      "id": "synthetic-model",
      "type": "chat"
    }
  }
}
EOF

PI_SOURCE_ROOT="$tmp/src" node --test \
	.planning/spikes/001-pi-transport-boundary/actual-pi-source.test.mjs
