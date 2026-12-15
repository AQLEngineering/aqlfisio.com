import json, re, sys, math
import osmium

class Clinics(osmium.SimpleHandler):
    def __init__(self):
        super().__init__(); self.points = []
    def add(self, obj, lat, lon):
        t = obj.tags
        name = t.get('name', '').strip()
        if not name or not math.isfinite(lat) or not math.isfinite(lon): return
        specialty = {s.strip().lower() for s in t.get('healthcare:speciality', '').split(';')}
        types = {'physiotherapist','physiotherapy','physical_therapy'}
        explicit = t.get('healthcare','').lower() in types or t.get('office','').lower() in types or bool(specialty & types)
        named = bool(re.search(r'fisioterap|physiotherap|fisiotherapy',name,re.I)) and (bool(t.get('healthcare')) or t.get('amenity') in ('clinic','doctors'))
        if explicit or named: self.points.append({'name':name,'point':[round(lat,6), round(lon,6)]})
    def node(self,n):
        if n.tags.get('name') and n.location.valid(): self.add(n,n.location.lat,n.location.lon)
    def way(self,w):
        if not w.tags.get('name'): return
        pts=[(n.lat,n.lon) for n in w.nodes if n.location.valid()]
        if pts: self.add(w,sum(x[0] for x in pts)/len(pts),sum(x[1] for x in pts)/len(pts))

h=Clinics(); h.apply_file(sys.argv[1], locations=True, idx='flex_mem')
unique = sorted({(p['name'],*p['point']) for p in h.points})
assert unique, 'No points extracted; refusing empty dataset'
with open(sys.argv[2],'w',encoding='utf8') as f:
    json.dump({'source':'OpenStreetMap contributors','license':'ODbL 1.0','clinics':[{'name':n,'point':[lat,lon]} for n,lat,lon in unique]},f,ensure_ascii=False,separators=(',',':'))
    f.write('\n')
print(f'{len(unique)} clinic points')
