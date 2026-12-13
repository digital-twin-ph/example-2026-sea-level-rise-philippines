"""The hospitals of the Department of Health's National Health Facility Registry inside each study area.

Reads PhilFacilities' API (https://api.philapi.tech), which joins the registry with the National Housing Authority's
positions for it and with OpenStreetMap. A hospital is kept when PhilFacilities links it to a registry record
(dataset doh-nhfr); a hospital known only from OpenStreetMap is left out. One file per study area, in
data/non-commercial/: the positions' licence is not established, so the files are kept apart from the open ones.

Usage: python3 scripts/registry_hospitals.py
"""
import csv
import json
import subprocess
from pathlib import Path

API = 'https://api.philapi.tech/v1/facilities'
HERE = Path(__file__).resolve().parent.parent
AREAS = {'manila': '145', 'surigao': '1708'}
COLUMNS = ['registry_id', 'name', 'official_name', 'facility_subtype', 'ownership', 'municipality_name',
           'province_name', 'latitude', 'longitude', 'location_method', 'gauge_city', 'site_id', 'philfacilities_id']


def get(url):
    # curl, not urllib: the API refuses Python's default client.
    out = subprocess.run(['curl', '-sf', '-m', '90', url], check=True, capture_output=True).stdout
    return json.loads(out)


def box(city):
    ring = json.loads((HERE / 'data' / f'{city}-study-area.geojson').read_text())['features'][0]['geometry']['coordinates'][0]
    xs, ys = [p[0] for p in ring], [p[1] for p in ring]
    return f'{min(xs)},{min(ys)},{max(xs)},{max(ys)}'


for city, site in AREAS.items():
    found = get(f'{API}/within?bbox={box(city)}&type=health_facility&subtype=HOSPITAL&limit=1000')
    if found.get('truncated'):
        raise SystemExit(f'{city}: the API cut the list short; ask for fewer at a time.')
    rows = []
    for item in found['items']:
        registry = [r['source_record_id'] for r in item['source_refs'] if r['dataset_slug'] == 'doh-nhfr']
        if not registry:
            continue
        record = get(f"{API}/{item['id']}")
        where, place = item['location'], item['geography']
        rows.append({'registry_id': registry[0], 'name': item['display_name'], 'official_name': record.get('official_name') or '',
                     'facility_subtype': item['facility_subtype'], 'ownership': item['ownership'],
                     'municipality_name': place.get('municipality_name') or '', 'province_name': place.get('province_name') or '',
                     'latitude': '' if where.get('latitude') is None else where['latitude'],
                     'longitude': '' if where.get('longitude') is None else where['longitude'],
                     'location_method': where.get('method') or '', 'gauge_city': city, 'site_id': site,
                     'philfacilities_id': item['id']})
    rows.sort(key=lambda r: r['name'])
    path = HERE / 'data' / 'non-commercial' / f'hospitals-doh-registry-{city}.csv'
    with path.open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=COLUMNS)
        writer.writeheader()
        writer.writerows(rows)
    print(f'{path.relative_to(HERE)}: {len(rows)} hospitals of {len(found["items"])} the API lists in the box')
