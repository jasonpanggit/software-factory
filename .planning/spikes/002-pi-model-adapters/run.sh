#!/bin/sh
set -eu

commit=c61040c273f36951e1df3fdd4338d6fc41239427
spike_dir="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
if [ ! -d "$spike_dir/node_modules/openai" ] || [ ! -d "$spike_dir/node_modules/@anthropic-ai/sdk" ]; then
	echo "Missing dependencies: run npm ci --ignore-scripts --no-audit --no-fund --prefix $spike_dir" >&2
	exit 1
fi

tmp="$(mktemp -d "${TMPDIR:-/tmp}/pi-adapters-spike.XXXXXX")"
trap 'rm -rf "$tmp"' EXIT

curl --fail --silent --show-error --location \
	"https://codeload.github.com/earendil-works/pi/tar.gz/$commit" \
	--output "$tmp/source.tar.gz"
tar -xzf "$tmp/source.tar.gz" -C "$tmp"
root="$tmp/pi-$commit"

mkdir -p "$root/node_modules/@earendil-works"
ln -s "$root/packages/schema" "$root/node_modules/@earendil-works/pi-schema"
ln -s "$root/packages/telemetry" "$root/node_modules/@earendil-works/pi-telemetry"
ln -s "$spike_dir/node_modules/openai" "$root/node_modules/openai"
ln -s "$spike_dir/node_modules/partial-json" "$root/node_modules/partial-json"
ln -s "$spike_dir/node_modules/@anthropic-ai" "$root/node_modules/@anthropic-ai"

mkdir -p "$root/packages/ai/src/providers/data"
cat >"$root/packages/ai/src/providers/data/github-copilot.json" <<'EOF'
{
  "openai-completions": {
    "chat:gpt-4.1": {
      "id": "gpt-4.1",
      "type": "chat"
    }
  },
  "openai-responses": {
    "chat:gpt-5.6-sol": {
      "id": "gpt-5.6-sol",
      "name": "GPT-5.6 Sol",
      "type": "chat",
      "api": "openai-responses",
      "provider": "github-copilot",
      "baseUrl": "https://api.individual.githubcopilot.com",
      "reasoning": true,
      "input": ["text"],
      "cost": {"input": 0, "output": 0, "cacheRead": 0, "cacheWrite": 0},
      "contextWindow": 128000,
      "maxTokens": 8192,
      "headers": {
        "User-Agent": "GitHubCopilotChat/0.35.0",
        "Editor-Version": "vscode/1.107.0",
        "Editor-Plugin-Version": "copilot-chat/0.35.0",
        "Copilot-Integration-Id": "vscode-chat"
      }
    }
  },
  "anthropic-messages": {
    "chat:claude-haiku-4.5": {
      "id": "claude-haiku-4.5",
      "type": "chat"
    }
  }
}
EOF

set -- "$spike_dir/adapters.test.mjs"
if [ "${PI_BROKER_INTEGRATION:-0}" = "1" ]; then
	set -- "$@" "$spike_dir/../003-broker-0-live-test/broker-pi-integration.test.mjs"
fi

PI_SOURCE_ROOT="$root/packages/ai/src" node --experimental-sqlite --conditions=source --test "$@"
