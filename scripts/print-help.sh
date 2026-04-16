#!/usr/bin/env bash
set -euo pipefail

makefile_path="${1:-Makefile}"

printf "Usage: make <target>\n"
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
  line=$0
  sub(/^##[ \t]+/, "", line)
  if (pending == "") {
    pending=line
  } else {
    pending=pending "\n                   " line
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
function add(t, d,    g) {
  if (t == "dev" || t == "reset" || t == "test" || t == "migrate" || t == "lint") g = "Development"
  else if (t == "prod" || t == "prod-seed" || t == "prod-studio" || t == "prod-down") g = "Production"
  else if (t ~ /^(clean|fclean)/) g = "Cleanup"
  else return
  n[g]++
  tg[g, n[g]] = t
  ds[g, n[g]] = d
}
END {
  print ""
  print "Development:"
  for (i = 1; i <= n["Development"]; i++) printf "  %-16s %s\n", tg["Development", i], ds["Development", i]
  print ""
  print "Production:"
  for (i = 1; i <= n["Production"]; i++) printf "  %-16s %s\n", tg["Production", i], ds["Production", i]
  print ""
  print "Cleanup:"
  for (i = 1; i <= n["Cleanup"]; i++) printf "  %-16s %s\n", tg["Cleanup", i], ds["Cleanup", i]
  print ""
  print "Run '\''make help'\'' to show this message."
}
' "$makefile_path"
