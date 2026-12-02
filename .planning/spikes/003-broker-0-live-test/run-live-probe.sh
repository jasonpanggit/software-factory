#!/bin/sh
set -eu

commit=c61040c273f36951e1df3fdd4338d6fc41239427
spike_dir="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
adapter_dir="$spike_dir/../002-pi-model-adapters"

if [ "$#" -gt 1 ] || {
	[ "$#" -eq 1 ] &&
		[ "$1" != "--preflight-only" ] &&
		[ "$1" != "--self-test-only" ] &&
		[ "$1" != "--catalog-only" ];
}; then
	echo "Usage: $0 [--preflight-only|--self-test-only|--catalog-only]" >&2
	exit 2
fi
if [ "$(uname -s)" != "Darwin" ] || [ ! -x /usr/bin/sandbox-exec ]; then
	echo "This bounded live probe requires macOS sandbox-exec." >&2
	exit 1
fi
case "$(node -p 'Number(process.versions.node.split(".")[0])')" in
	''|*[!0-9]*)
		echo "Unable to determine the Node.js version." >&2
		exit 1
		;;
	*)
		if [ "$(node -p 'Number(process.versions.node.split(".")[0])')" -lt 22 ]; then
			echo "Node.js 22 or newer is required." >&2
			exit 1
		fi
		;;
esac
if [ ! -d "$adapter_dir/node_modules/openai" ] ||
	[ ! -d "$adapter_dir/node_modules/partial-json" ] ||
	[ ! -d "$adapter_dir/node_modules/@anthropic-ai/sdk" ]; then
	echo "Missing pinned Pi adapter dependencies; run the offline spike setup first." >&2
	exit 1
fi

tmp="$(mktemp -d /tmp/b0-src.XXXXXX)"
tmp="$(CDPATH= cd -- "$tmp" && pwd -P)"
case "$tmp" in
	/private/tmp/b0-src.*|/tmp/b0-src.*) ;;
	*)
		echo "Refusing to use an unexpected temporary source path." >&2
		exit 1
		;;
esac
cleanup() {
	case "$tmp" in
		/private/tmp/b0-src.*|/tmp/b0-src.*) rm -rf -- "$tmp" ;;
		*) echo "Refusing to remove unexpected path: $tmp" >&2; exit 1 ;;
	esac
}
trap cleanup EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

curl --fail --silent --show-error --location \
	"https://codeload.github.com/earendil-works/pi/tar.gz/$commit" \
	--output "$tmp/source.tar.gz"
tar -xzf "$tmp/source.tar.gz" -C "$tmp"
root="$tmp/pi-$commit"

mkdir -p "$root/node_modules/@earendil-works"
ln -s "$root/packages/schema" "$root/node_modules/@earendil-works/pi-schema"
ln -s "$root/packages/telemetry" "$root/node_modules/@earendil-works/pi-telemetry"
ln -s "$adapter_dir/node_modules/openai" "$root/node_modules/openai"
ln -s "$adapter_dir/node_modules/partial-json" "$root/node_modules/partial-json"
mkdir -p "$root/node_modules/@anthropic-ai"
ln -s "$adapter_dir/node_modules/@anthropic-ai/sdk" "$root/node_modules/@anthropic-ai/sdk"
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

PI_SOURCE_ROOT="$root/packages/ai/src" \
	node --experimental-sqlite --conditions=source "$spike_dir/live-probe.mjs" "$@"
