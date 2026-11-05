"""Upload actual HTML files to Nu using its multipart file field.

No packages required. This sends only the three public prototype HTML files;
it does not send Git metadata, local documents or credentials.
"""
from pathlib import Path
from datetime import datetime, timezone
import hashlib
import json
import argparse
import urllib.request
import uuid

root = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--endpoint', default='https://validator.w3.org/nu/?out=json')
parser.add_argument('--pages', nargs='+', choices=['index','studio','booking'], default=['index','studio','booking'])
args = parser.parse_args()
endpoint = args.endpoint
service = 'W3C Nu' if endpoint.startswith('https://validator.w3.org/') else 'Nu Html Checker (validator.nu fallback)'
failed = False
for page in args.pages:
    file = root / f'{page}.html'
    content = file.read_bytes()
    boundary = 'GradStudioUpload' + uuid.uuid4().hex
    body = (f'--{boundary}\r\nContent-Disposition: form-data; name="out"\r\n\r\njson\r\n'
            f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="{file.name}"\r\n'
            'Content-Type: text/html; charset=utf-8\r\n\r\n').encode() + content + f'\r\n--{boundary}--\r\n'.encode()
    request = urllib.request.Request(endpoint, data=body, headers={
        'Content-Type': f'multipart/form-data; boundary={boundary}',
        'User-Agent': 'GradStudio-PA2-HTML-validation/1.0',
    })
    with urllib.request.urlopen(request, timeout=60) as response:
        payload = response.read().decode('utf-8')
        if 'json' not in response.headers.get('Content-Type', ''):
            raise RuntimeError(f'Expected Nu JSON, got {response.status} {response.url} {response.headers.get("Content-Type")}: {payload[:800]}')
        result = json.loads(payload)
    messages = result.get('messages', [])
    errors = [m for m in messages if m.get('type') == 'error']
    warnings = [m for m in messages if m.get('subType') == 'warning']
    record = {
        'producer': f'Assistant-run {service} multipart File upload',
        'checked_at_utc': datetime.now(timezone.utc).isoformat(),
        'endpoint': endpoint, 'filename': file.name,
        'sha256': hashlib.sha256(content).hexdigest(),
        'errors': len(errors), 'warnings': len(warnings), 'response': result,
    }
    (root / 'checks' / f'validator-{page}.json').write_text(json.dumps(record, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    summary = f'{service} — multipart File upload\nEndpoint: {endpoint}\nFile: {file.name}\nProducer: assistant, not student\nChecked UTC: {record["checked_at_utc"]}\nSHA256: {record["sha256"]}\nErrors: {len(errors)}\nWarnings: {len(warnings)}\n\n'
    summary += '\n'.join(f'{m.get("type")}: {m.get("message")}' for m in messages)
    (root / 'checks' / f'validator-{page}.txt').write_text(summary.rstrip()+'\n', encoding='utf-8')
    print(f'{page}: {len(errors)} errors, {len(warnings)} warnings')
    failed |= bool(errors)
raise SystemExit(1 if failed else 0)
