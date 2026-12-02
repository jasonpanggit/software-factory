#!/bin/sh
set -eu

spike_dir="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
node --experimental-sqlite --test "$spike_dir/broker.test.mjs"
PI_BROKER_INTEGRATION=1 sh "$spike_dir/../002-pi-model-adapters/run.sh"
