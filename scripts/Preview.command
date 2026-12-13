#!/bin/zsh
# Double-click from Finder to reopen the local review after a restart.
set -eu
cd "$(dirname "$0")/.."
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
for port in 4174 4175 4176; do
  url="http://127.0.0.1:$port/portfolio/"
  if ! curl -fsS --max-time 2 "$url" >/dev/null 2>&1; then
    node -e 'require("node:child_process").spawn(process.execPath,
      ["scripts/preview.mjs",process.argv[1]],
      {detached:true,stdio:"ignore"}).unref()' "$port"
    for attempt in {1..20}; do
      if curl -fsS --max-time 1 "$url" >/dev/null 2>&1; then break; fi
      sleep 0.1
    done
  fi
  if curl -fsS --max-time 2 "$url" 2>/dev/null | cmp -s index.html - &&
     curl -fsS --max-time 2 "${url}edition.js" 2>/dev/null | cmp -s edition.js -; then
    echo "$url"
    if [[ "${1:-}" != "--check" ]]; then open "$url"; fi
    exit 0
  fi
done
echo "The local server could not start. Opening the file preview with a wide-angle film player."
if [[ "${1:-}" != "--check" ]]; then open index.html; fi
exit 1
