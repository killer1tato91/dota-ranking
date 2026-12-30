import sys,os,json,gzip,subprocess; sys.path.insert(0,'servidor/repe'); import repe
for m,g in ((9179630946,[1103884583]),(9176942679,[1103884583])):
    o=repe.lee(m,[],g); print(json.dumps(o)); d=json.load(gzip.open('sale.json.gz')); c=d['cero']; print('cero',c)
    for x in d['caidas']: print('CAE',round(x[0],1),x[1],x[3:])
    if m==9179630946: print(subprocess.run(['java','-Xmx4g','-cp','servidor/repe/build/install/repe/lib/*','Ver','r.dem'],capture_output=True,text=True).stdout[:60000])
