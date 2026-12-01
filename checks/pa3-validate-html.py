"""Validate rendered PA#3 SPA HTML snapshots via Nu HTML Checker."""
from __future__ import annotations

import argparse
import hashlib
import json
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_HTML_DIR = Path('/tmp/pa3-html')


def upload_file(endpoint: str, html_path: Path) -> dict:
    content = html_path.read_bytes()
    boundary = 'GradStudioPA3Html' + uuid.uuid4().hex
    body = (
        f'--{boundary}\r\nContent-Disposition: form-data; name="out"\r\n\r\njson\r\n'
        f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="{html_path.name}"\r\n'
        'Content-Type: text/html; charset=utf-8\r\n\r\n'
    ).encode() + content + f'\r\n--{boundary}--\r\n'.encode()
    request = urllib.request.Request(
        endpoint,
        data=body,
        headers={
            'Content-Type': f'multipart/form-data; boundary={boundary}',
            'User-Agent': 'GradStudio-PA3-HTML-validation/1.0',
        },
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        payload = response.read().decode('utf-8')
        ctype = response.headers.get('Content-Type', '')
        if 'json' not in ctype:
            raise RuntimeError(f'Expected JSON from {endpoint}, got {response.status} {ctype}: {payload[:400]}')
        result = json.loads(payload)
    messages = result.get('messages', [])
    errors = [m for m in messages if m.get('type') == 'error']
    warnings = [m for m in messages if m.get('subType') == 'warning']
    return {
        'filename': html_path.name,
        'sha256': hashlib.sha256(content).hexdigest(),
        'errors': len(errors),
        'warnings': len(warnings),
        'messages': messages,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--html-dir', type=Path, default=DEFAULT_HTML_DIR)
    parser.add_argument('--endpoint', default='https://validator.w3.org/nu/?out=json')
    parser.add_argument('--fallback', default='https://validator.nu/?out=json')
    args = parser.parse_args()

    files = sorted(args.html_dir.glob('*.html'))
    if not files:
        raise SystemExit(f'No HTML snapshots found in {args.html_dir}')

    endpoint = args.endpoint
    results = []
    any_error = False
    for html_path in files:
        try:
            record = upload_file(endpoint, html_path)
            used_endpoint = endpoint
        except (urllib.error.HTTPError, urllib.error.URLError, RuntimeError) as err:
            if endpoint != args.fallback and args.fallback:
                print(f'{html_path.name}: primary {endpoint} failed ({err}); trying fallback {args.fallback}')
                record = upload_file(args.fallback, html_path)
                used_endpoint = args.fallback
            else:
                raise
        record['endpoint'] = used_endpoint
        results.append(record)
        any_error |= record['errors'] > 0
        print(f'{html_path.name}: {record["errors"]} errors, {record["warnings"]} warnings ({used_endpoint})')

    summary = {
        'producer': 'Assistant-run Nu HTML Checker multipart upload on rendered PA#3 DOM snapshots',
        'checked_at_utc': datetime.now(timezone.utc).isoformat(),
        'total_screens': len(results),
        'total_errors': sum(r['errors'] for r in results),
        'total_warnings': sum(r['warnings'] for r in results),
        'screens': results,
    }
    json_out = ROOT / 'checks' / 'pa3-html-validation.json'
    txt_out = ROOT / 'checks' / 'pa3-html-validation.txt'
    json_out.write_text(json.dumps(summary, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    lines = [
        'PA#3 Nu HTML Validation Summary',
        f'Checked UTC: {summary["checked_at_utc"]}',
        f'Screens: {summary["total_screens"]}, Total errors: {summary["total_errors"]}, Total warnings: {summary["total_warnings"]}',
        '',
    ]
    for r in results:
        lines.append(f'- {r["filename"]}: {r["errors"]} errors, {r["warnings"]} warnings [{r["endpoint"]}] (sha256 {r["sha256"][:12]})')
        for m in r['messages']:
            kind = m.get('subType') or m.get('type')
            lines.append(f'    {kind}: {m.get("message")}')
    txt_out.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    return 1 if any_error else 0


if __name__ == '__main__':
    raise SystemExit(main())
