"""Provision only the dedicated authentication-event reader in the existing lab."""

import argparse
import json
from pathlib import Path
import re
import secrets
import subprocess

ROOT = Path(__file__).resolve().parents[1]
ENV = ROOT / ".env"
NAME = "LAB_AUDIT_READER_SECRET"
DESCRIPTION = json.loads(
    (ROOT / "identity-provider/realm/hust-sso-lab-realm.json").read_text(encoding="utf-8")
)
READER = next(client for client in DESCRIPTION["clients"] if client["clientId"] == "lab-audit-reader")


def local_secret(prepare):
    original = ENV.read_bytes()
    matches = re.findall(rb"(?m)^LAB_AUDIT_READER_SECRET=([^\r\n]+)\r?$", original)
    if not matches and prepare:
        value = secrets.token_urlsafe(48).encode("ascii")
        with ENV.open("ab") as target:
            target.write((b"" if original.endswith(b"\n") else b"\n") + NAME.encode() + b"=" + value + b"\n")
        return value.decode("ascii")
    if len(matches) != 1 or not re.fullmatch(rb"[A-Za-z0-9_-]{64}", matches[0]):
        raise SystemExit(f"Missing or invalid {NAME}. Use --prepare for a new reader.")
    return matches[0].decode("ascii")


def apply(secret):
    client = dict(READER, secret=secret)
    script = """set -eu
work=$(mktemp -d)
step=bootstrap
trap 'rc=$?; rm -f "$work/admin.json" "$work/reader.json" "$work/client.json" "$work/role.json" "$work/denied.log"; rmdir "$work"; if [ "$rc" -ne 0 ]; then printf "Audit step: %s\n" "$step" >&2; fi' EXIT
realm=hust-sso-lab
keycloak=/opt/keycloak/bin/kcadm.sh
server=http://localhost:8080
k() { "$keycloak" "$@" --config "$work/admin.json"; }
reader() { "$keycloak" "$@" --config "$work/reader.json"; }
k config credentials --server "$server" --realm master --user "$KC_BOOTSTRAP_ADMIN_USERNAME" --password "$KC_BOOTSTRAP_ADMIN_PASSWORD" >/dev/null
step=client-lookup
ids=$(k get clients -r "$realm" -q clientId=lab-audit-reader --fields id --format csv --noquotes)
id=$(printf '%s\n' "$ids" | grep -E '^[0-9a-f-]{36}$' || true)
if [ -z "$id" ]; then
  step=client-create
  cat >"$work/client.json" <<'CLIENT'
""" + json.dumps(client) + """
CLIENT
  id=$(k create clients -r "$realm" -f "$work/client.json" -i)
fi
step=reader-credentials
reader config credentials --server "$server" --realm "$realm" --client lab-audit-reader --secret 'READER_SECRET' >/dev/null
step=reader-scope
scope_line=$(k get client-scopes -r "$realm" --fields id,name --format csv --noquotes | grep -E '^[0-9a-f-]{36},kc-admin-api$')
scope=${scope_line%,*}
management=$(k get clients -r "$realm" -q clientId=realm-management --fields id --format csv --noquotes | grep -E '^[0-9a-f-]{36}$')
k update "clients/$id/default-client-scopes/$scope" -r "$realm" -n >/dev/null
{
  printf '%s\n' '['
  k get "clients/$management/roles/view-events" -r "$realm"
  printf '%s\n' ']'
} >"$work/role.json"
k create "clients/$id/scope-mappings/clients/$management" -r "$realm" -f "$work/role.json" >/dev/null
k update "clients/$id" -r "$realm" -s fullScopeAllowed=false >/dev/null
step=role-mapping
k add-roles -r "$realm" --uusername service-account-lab-audit-reader --cclientid realm-management --rolename view-events >/dev/null
step=events-config
k update events/config -r "$realm" -s eventsEnabled=true -s eventsExpiration=604800 -s 'enabledEventTypes=EVENT_TYPES' >/dev/null
step=reader-authentication
reader config credentials --server "$server" --realm "$realm" --client lab-audit-reader --secret 'READER_SECRET' >/dev/null
step=permission-matrix
reader get events -r "$realm" -q max=1 >/dev/null
for resource in users clients; do
  step="reader-$resource-denial"
  if reader get "$resource" -r "$realm" >/dev/null 2>"$work/denied.log"; then exit 41; fi
  grep -Eqi '(^|[^0-9])403([^0-9]|$)|HTTP Forbidden' "$work/denied.log" || exit 42
done
step=reader-builtin-permissions
reader get admin-events -r "$realm" -q max=1 >/dev/null
reader get events/config -r "$realm" >/dev/null
printf '%s\n' 'Reader can read events, admin events and events config; user and client reads return 403.'
"""
    script = script.replace("EVENT_TYPES", json.dumps(DESCRIPTION["enabledEventTypes"], separators=(",", ":")))
    script = script.replace("READER_SECRET'", secret + "'")
    result = subprocess.run(
        ["docker", "--context", "desktop-linux", "exec", "-i", "hust-sso-lab-keycloak-1", "sh", "-s"],
        input=script.encode("utf-8"), capture_output=True,
    )
    if result.returncode:
        step = re.search(rb"Audit step: ([a-z-]+)", result.stderr)
        name = step[1].decode("ascii") if step else "docker"
        status = re.search(rb"\b(400|401|403|404)\b", result.stderr)
        error = f"HTTP {status[1].decode('ascii')}" if status else "request failed"
        raise SystemExit(f"Audit gate failed at {name} ({error}, exit {result.returncode}).")
    print(result.stdout.decode("utf-8").strip())


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    options = parser.add_mutually_exclusive_group(required=True)
    options.add_argument("--prepare", action="store_true")
    options.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    secret = local_secret(args.prepare)
    if args.apply:
        apply(secret)
    else:
        print("Dedicated audit credential is ready in the existing local .env.")
