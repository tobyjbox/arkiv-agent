#!/bin/sh
# Throwaway spike probe: one JSON-RPC call, paced to 1 req/s. Usage: rpc.sh <rabdi|tiramisu> <method> '<params json>'
case "$1" in
  rabdi) URL=https://rpc.rabdi.db-chain.testnet.arkiv.network ;;
  tiramisu) URL=https://rpc.tiramisu.db-chain.testnet.arkiv.network ;;
  *) echo "network?" >&2; exit 2 ;;
esac
sleep 1
curl -s -m 60 -w '\n[http %{http_code} %{time_total}s %{size_download}B]\n' -H 'content-type: application/json' \
  --data "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"$2\",\"params\":${3:-[]}}" "$URL"
