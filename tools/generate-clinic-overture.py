import json, math, sys
import duckdb
from pathlib import Path
con=duckdb.connect()
con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2'; SET threads=4;")
rows=con.execute("""
SELECT names.primary AS name, bbox.ymin AS lat, bbox.xmin AS lon
FROM read_parquet('s3://overturemaps-us-west-2/release/2026-11-18.0/theme=places/type=place/*', hive_partitioning=true)
WHERE ((bbox.xmin BETWEEN -9.6 AND -6.1 AND bbox.ymin BETWEEN 36.8 AND 42.2)
 OR (bbox.xmin BETWEEN -17.5 AND -16.2 AND bbox.ymin BETWEEN 32.3 AND 33.3)
 OR (bbox.xmin BETWEEN -31.5 AND -24.5 AND bbox.ymin BETWEEN 36.8 AND 40.1))
 AND list_contains(list_transform(addresses, lambda a: a.country), 'PT')
 AND names.primary IS NOT NULL
 AND (confidence IS NULL OR confidence >= 0.55)
 AND coalesce(operating_status, '') NOT IN ('permanently_closed')
 AND NOT contains(lower(coalesce(CAST(sources AS VARCHAR),'')), 'foursquare')
 AND (regexp_matches(lower(coalesce(CAST(taxonomy AS VARCHAR),'') || ' ' || coalesce(basic_category,'')), 'physio|physical_therap|fisioterap')
 OR regexp_matches(lower(names.primary), 'fisioterap|physiotherap|physical therapy'))
""").fetchall()
points=sorted({(name.strip(),round(lat,6),round(lon,6)) for name,lat,lon in rows if name and name.strip() and math.isfinite(lat) and math.isfinite(lon)})
assert points, 'No records selected; preserving existing data'
data={'source':'Overture Maps Foundation, Places','release':'2026-11-18.0','license':'CDLA-Permissive-2.0 / CC0-1.0; Foursquare excluded','attribution':'https://docs.overturemaps.org/attribution/','clinics':[{'name':n,'point':[lat,lon]} for n,lat,lon in points]}
Path(sys.argv[1]).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
print(f'{len(points)} Overture clinic points')
