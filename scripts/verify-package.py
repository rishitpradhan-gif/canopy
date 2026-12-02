"""Optional development check. Requires Python 3 and Node 22+."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from urllib.request import urlopen
import subprocess, os, socket, time, json, io
from verify_download import verified_archive

root = Path(__file__).resolve().parents[1]
with TemporaryDirectory(prefix='canopy-package-') as temp:
    snapshot = verified_archive(root/'dist/downloads/canopy-local.zip', root/'dist/downloads/SHA256SUMS.txt')
    with ZipFile(io.BytesIO(snapshot)) as z:
        assert z.testzip() is None
        for name in z.namelist():
            parts = Path(name).parts
            assert 'pipeline-failures' not in parts, name
            assert name != 'canopy/docs/pipeline-status.json', name
            assert not any(part.startswith('.') for part in parts), name
        z.extractall(temp)
    app = Path(temp)/'canopy'
    output = subprocess.check_output(['node','cli.mjs','analyze','docs/example-capsule.json'], cwd=app)
    report = json.loads(output)
    assert report['summary']['shared_windows'] == 6
    evidence=json.loads(subprocess.check_output(['node','cli.mjs','challenge','docs/example-capsule.json'],cwd=app))
    assert len(evidence['trials'])==9
    with socket.socket() as s:
        s.bind(('127.0.0.1',0))
        port=s.getsockname()[1]
    p = subprocess.Popen(['node','server.mjs'], cwd=app, env={**os.environ,'PORT':str(port)}, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    try:
        for _ in range(50):
            try:
                with urlopen(f'http://127.0.0.1:{port}',timeout=1) as r:
                    assert r.status==200 and b'A signal needs' in r.read()
                break
            except OSError:
                if p.poll() is not None:
                    raise RuntimeError(p.stderr.read().decode())
                time.sleep(.1)
        else:
            raise RuntimeError('Extracted app did not start')
        print(json.dumps({'download_sha256':'passed','zip_integrity':'passed','extracted_cli':'passed','extracted_challenge':'passed','extracted_app':'passed','shared_windows':6}))
    finally:
        p.terminate()
        p.communicate(timeout=5)
