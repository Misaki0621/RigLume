"""Check the Git index or all reachable commits of the proposed branch. Never print secret values."""
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path


def git(*args):
    return subprocess.check_output(["git", *args])


def check_paths(names):
    forbidden = re.compile(
        r"(^|/)(\.env(?:\..*)?|\.config|\.local|captures|pairings|diagnostics|"
        r"local\.properties|adbkey.*|(?:config|credentials|secrets|keyring)\.json(?:\.bak)?|"
        r"(?:id_rsa|id_ed25519)(?:\.pub)?|[^/]*\.local\.json)(?:/|$)"
        r"|\.(?:pem|key|p8|p12|pfx|jks|keystore|kdbx|cer|apk|aab|exe|dll|sys|dmp|log|etl|pcap\d*|bak|db|sqlite\d*)$",
        re.I,
    )
    count = sum(bool(forbidden.search(name)) for name in set(names) if name)
    if count:
        raise SystemExit(f"Blocked {count} private or generated path(s). Review staged paths or branch history locally.")


def check(target):
    gitdir = Path(os.fsdecode(git("rev-parse", "--absolute-git-dir").strip()))
    binary = gitdir / "privacy" / ("gitleaks.exe" if os.name == "nt" else "gitleaks")
    scanner = str(binary) if binary.is_file() else shutil.which("gitleaks")
    if not scanner:
        raise SystemExit("Missing Gitleaks. Install it locally before publishing.")
    flags = ["--no-banner", "--redact=100", "--ignore-gitleaks-allow", "--exit-code=8"]
    if target == "--staged":
        names = os.fsdecode(git("ls-files", "-z")).split("\0")
        flags.append("--staged")
    else:
        revision = git("rev-parse", "--verify", "--end-of-options", target + "^{commit}").decode().strip()
        names = os.fsdecode(git("log", "--root", "--full-history", "-m", "--format=", "--name-only",
                               "-z", revision)).split("\0")
        flags.append("--log-opts=--root --full-history -m " + revision)
    check_paths(names)
    code = subprocess.run([scanner, "git", ".", *flags], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode
    if code:
        raise SystemExit("Credential detection blocked this operation. Review locally with a redacted scan."
                         if code == 8 else f"Secret scan failed ({code}). Publication blocked.")
    print("RigLume: path and credential checks passed.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: riglume-privacy.py HEAD | --staged | --pre-push")
    if sys.argv[1] == "--pre-push":
        for line in sys.stdin:
            _, local_oid, _, _ = line.split()
            if local_oid.strip("0"):
                check(local_oid)
    else:
        check(sys.argv[1])
