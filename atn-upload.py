#!/usr/bin/env python3
"""Upload an .xpi to addons.thunderbird.net as a new listed version.

    ATN_API_KEY=... ATN_API_SECRET=... ./atn-upload.py dist/auto-layout-switcher-<version>-atn.xpi

Uses the ATN signing API (v4): a PUT to /api/v4/addons/<id>/versions/<version>/
with a fresh HMAC-SHA256 JWT per request. Get the key and secret from
https://addons.thunderbird.net/developers/addon/api/key/

After the upload, the script polls until ATN has validated the file and exits
non-zero if validation fails. Human review of the listed version happens later,
on ATN's side; the script does not wait for it.

Standard library only, so it runs on a bare GitHub runner.
"""
import base64
import hashlib
import hmac
import json
import os
import secrets
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
import zipfile

BASE_URL = os.environ.get("ATN_BASE_URL", "https://addons.thunderbird.net").rstrip("/")
POLL_SECONDS = 10
POLL_TIMEOUT = 600


def b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def make_jwt(key: str, secret: str) -> str:
    now = int(time.time())
    header = {"alg": "HS256", "typ": "JWT"}
    # exp may be at most 5 minutes after iat.
    payload = {"iss": key, "jti": secrets.token_hex(16), "iat": now, "exp": now + 240}
    signing_input = f"{b64url(json.dumps(header).encode())}.{b64url(json.dumps(payload).encode())}"
    sig = hmac.new(secret.encode(), signing_input.encode(), hashlib.sha256).digest()
    return f"{signing_input}.{b64url(sig)}"


def request(method, url, key, secret, body=None, content_type=None):
    headers = {"Authorization": f"JWT {make_jwt(key, secret)}", "Accept": "application/json"}
    if content_type:
        headers["Content-Type"] = content_type
    req = urllib.request.Request(url, data=body, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            return resp.status, json.loads(resp.read() or b"{}")
    except urllib.error.HTTPError as err:
        raw = err.read()
        try:
            return err.code, json.loads(raw)
        except ValueError:
            return err.code, {"error": raw.decode(errors="replace")}


def multipart(fields, file_field, file_name, file_bytes):
    boundary = uuid.uuid4().hex
    parts = []
    for name, value in fields.items():
        parts.append(
            f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode()
        )
    parts.append(
        (
            f"--{boundary}\r\n"
            f'Content-Disposition: form-data; name="{file_field}"; filename="{file_name}"\r\n'
            "Content-Type: application/x-xpinstall\r\n\r\n"
        ).encode()
        + file_bytes
        + b"\r\n"
    )
    parts.append(f"--{boundary}--\r\n".encode())
    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    xpi = sys.argv[1]
    key = os.environ.get("ATN_API_KEY")
    secret = os.environ.get("ATN_API_SECRET")
    if not key or not secret:
        sys.exit("ATN_API_KEY and ATN_API_SECRET must be set")

    with zipfile.ZipFile(xpi) as z:
        manifest = json.loads(z.read("manifest.json"))
    gecko = manifest["browser_specific_settings"]["gecko"]
    if "update_url" in gecko:
        sys.exit(f"{xpi} sets update_url; ATN rejects that. Build it with ./build.sh --atn")
    addon_id, version = gecko["id"], manifest["version"]

    url = (
        f"{BASE_URL}/api/v4/addons/{urllib.parse.quote(addon_id, safe='@')}"
        f"/versions/{urllib.parse.quote(version)}/"
    )
    with open(xpi, "rb") as f:
        body, ctype = multipart({"channel": "listed"}, "upload", os.path.basename(xpi), f.read())

    print(f"Uploading {xpi} ({addon_id} {version}) to {BASE_URL}")
    status, data = request("PUT", url, key, secret, body, ctype)
    if status == 409:
        sys.exit(f"Version {version} already exists on ATN: {data}")
    if status not in (201, 202):
        sys.exit(f"Upload failed (HTTP {status}): {json.dumps(data, indent=2)}")
    print(f"Uploaded (HTTP {status}), waiting for validation")

    status_url = data.get("url") or url
    deadline = time.time() + POLL_TIMEOUT
    while True:
        if data.get("processed"):
            break
        if time.time() > deadline:
            sys.exit(f"Validation did not finish within {POLL_TIMEOUT}s; check ATN developer hub")
        time.sleep(POLL_SECONDS)
        status, data = request("GET", status_url, key, secret)
        if status != 200:
            sys.exit(f"Status check failed (HTTP {status}): {json.dumps(data, indent=2)}")

    results = data.get("validation_results") or {}
    for msg in results.get("messages", []):
        print(f"  [{msg.get('type')}] {msg.get('message')}")
    if not data.get("valid"):
        sys.exit("Validation failed on ATN")
    print(f"Validation passed. Version {version} is submitted to ATN for review.")
    if data.get("reviewed"):
        print(f"Review: {'passed' if data.get('passed_review') else 'failed'}")


if __name__ == "__main__":
    main()
