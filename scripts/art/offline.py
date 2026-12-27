"""Linux launcher for Kidscade's local PNG tooling. Fail closed."""
import ctypes as c
import errno
import os
from pathlib import Path
import shutil
import sys

if sys.platform != "linux":
    sys.exit("Linux with libseccomp required")
node = shutil.which("node")
if not node:
    sys.exit("Node required")
lib = c.CDLL("libseccomp.so.2")
lib.seccomp_init.restype = c.c_void_p
ctx = c.c_void_p(lib.seccomp_init(0x7fff0000))  # SCMP_ACT_ALLOW
if not ctx:
    sys.exit("seccomp init failed")
for name in (b"socket", b"connect", b"sendto", b"sendmsg", b"sendmmsg", b"io_uring_setup"):
    nr = lib.seccomp_syscall_resolve_name(name)
    if nr < 0 or lib.seccomp_rule_add(ctx, 0x50000 | errno.EPERM, nr, 0):
        sys.exit("network filter unavailable")
if lib.seccomp_load(ctx):
    sys.exit("network filter activation failed")
lib.seccomp_release(ctx)
import socket
try:
    socket.socket()
except PermissionError:
    pass
else:
    sys.exit("socket check failed")
root = Path(__file__).resolve().parents[2]
args = (["--test", str(root / "tests/art-offline.test.cjs")]
        if sys.argv[1:] == ["--test"]
        else [str(root / "scripts/art/pack.cjs"), *sys.argv[1:]])
os.closerange(3, os.sysconf("SC_OPEN_MAX"))
os.execve(node, [node, *args], {"PATH": os.defpath, "KIDSCADE_FILTER": "on"})
