#!/bin/sh
set -eu

VERSION="${OKSHIP_VERSION:-0.1.0}"
URL="https://github.com/okship-hq/okship/releases/download/v${VERSION}/okship-${VERSION}.tgz"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js >= 20 is required. Install from https://nodejs.org/" >&2
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "Error: Node.js >= 20 is required (found v$(node -v))." >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "Error: npm is required." >&2
  exit 1
fi

echo "Installing okship v${VERSION} from GitHub Releases..."
npm install -g "$URL" --no-audit --no-fund

echo ""
echo "Installed okship $(okship --version)"
echo "Quick start:"
echo "  okship init my-app --json"
echo "  okship mcp   # stdio MCP server"
echo "  Docs: https://okship.vyrakit.com/SKILL.md"
