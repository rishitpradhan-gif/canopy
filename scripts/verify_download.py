"""Validate one published byte snapshot; SHA-256 is integrity, not authenticity."""
import hashlib
import hmac
import re
from pathlib import Path


def verified_archive(archive, checksum):
    archive = Path(archive)
    manifest = Path(checksum).read_text(encoding='ascii')
    match = re.fullmatch(r'([0-9a-f]{64})  ' + re.escape(archive.name) + r'\n?', manifest)
    if match is None:
        raise ValueError('Invalid download checksum manifest')
    # Read once and return the checked bytes so extraction cannot reopen a
    # different archive if a rebuild replaces the path after verification.
    snapshot = archive.read_bytes()
    if not hmac.compare_digest(hashlib.sha256(snapshot).hexdigest(), match[1]):
        raise ValueError('Download checksum mismatch; wait for the rebuild and retry')
    return snapshot
