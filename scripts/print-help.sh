#!/usr/bin/env bash
set -euo pipefail

makefile_path="${1:-Makefile}"

printf "Usage: make <target>\n\nTargets:\n"
awk '
BEGIN { pending="" }
/^[a-zA-Z0-9_.-]+:.*##/ {
  target=$1
  sub(/:.*/, "", target)
  desc=$0
  sub(/^.*##[ \t]*/, "", desc)
  add(target, desc)
  pending=""
  next
}
/^##[ \t]+/ {
  if (pending == "") {
    pending=$0
    sub(/^##[ \t]+/, "", pending)
  }
  next
}
/^[a-zA-Z0-9_.-]+:[^=]*$/ {
  target=$1
  sub(/:.*/, "", target)
  if (pending != "") {
    add(target, pending)
    pending=""
  }
}
function add(t, d, g) {
  if (t == "all" || t == "help") g = "General"
  else if (t ~ /^(dev|check-node|check-pnpm|check-tools|install-deps)/) g = "Development"
  else if (t ~ /^prod/) g = "Production"
  else g = "Cleanup"
  n[g]++
  tg[g, n[g]] = t
  ds[g, n[g]] = d
}
END {
  print ""
  print "General:"
  for (i = 1; i <= n["General"]; i++) printf "  %-15s %s\n", tg["General", i], ds["General", i]
  print ""
  print "Development:"
  for (i = 1; i <= n["Development"]; i++) printf "  %-15s %s\n", tg["Development", i], ds["Development", i]
  print ""
  print "Production:"
  for (i = 1; i <= n["Production"]; i++) printf "  %-15s %s\n", tg["Production", i], ds["Production", i]
  print ""
  print "Cleanup:"
  for (i = 1; i <= n["Cleanup"]; i++) printf "  %-15s %s\n", tg["Cleanup", i], ds["Cleanup", i]
}
' "$makefile_path"
