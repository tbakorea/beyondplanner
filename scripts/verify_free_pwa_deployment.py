"""Read-only verification of the public Free edition; no login or user data."""
import argparse
import hashlib
import json
import pathlib
import urllib.request
from urllib.parse import urljoin

ROOT = pathlib.Path(__file__).resolve().parents[1]


def verify(base):
    expected = json.loads((ROOT / 'free/build.json').read_text())

    def get(path):
        with urllib.request.urlopen(urljoin(base.rstrip('/')+'/', path), timeout=30) as response:
            assert response.status == 200, path
            return response.read()

    published = json.loads(get('free/build.json'))
    assert published == expected, 'Published Free build differs from this commit'
    for name, digest in expected['files'].items():
        data = get('free/'+name+'?rev='+expected['version'])
        assert hashlib.sha256(data).hexdigest() == digest, 'Free asset mismatch: '+name
    manifest = json.loads(get('free/manifest.webmanifest'))
    assert manifest['scope'] == manifest['start_url'] == manifest['id'] == '/free/'
    assert hashlib.sha256(get('free/')).hexdigest() == expected['files']['index.html']
    ads = json.loads(get('free/ads.json'))
    assert isinstance(ads.get('enabled'), bool) and isinstance(ads.get('campaigns'), list)
    print(json.dumps({'version': expected['version'], 'verifiedAssets': len(expected['files']),
                      'scope': manifest['scope'], 'activeAdsConfigured': len(ads['campaigns']),
                      'accountDataAccessed': False}))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', default='https://beyondplanner.vercel.app/')
    verify(parser.parse_args().base)
