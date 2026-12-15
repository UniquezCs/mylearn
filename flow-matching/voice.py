import subprocess as sp, json, pathlib, tempfile, math
root=pathlib.Path(__file__).parent.absolute()
with tempfile.TemporaryDirectory() as folder:
    files=[]
    for i,part in enumerate(sum(json.loads((root/'narration.json').read_text()),[])):
        p=f'{folder}/{i}.aiff'
        sp.run(['say','-v','Tingting','-r','206','-o',p,part],check=True)
        dur=float(sp.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]))
        print(i,dur,flush=True)
        files.append((p,dur))
    spans=[max(6,math.ceil((d+.55)*2)/2) for _,d in files]
    print(spans, sum(spans))
    filters=';'.join(f'[{i}:a]adelay=230:all=1,apad=whole_dur={s},atrim=duration={s},asetpts=PTS-STARTPTS[a{i}]' for i,s in enumerate(spans))+';'+''.join(f'[a{i}]' for i in range(len(files)))+f'concat=n={len(files)}:v=0:a=1,volume=0.9[out]'
    sp.run(['ffmpeg','-v','error','-y']+sum([['-i',p] for p,d in files],[])+['-filter_complex',filters,'-map','[out]','-ar','44100','-b:a','96k',str(root/'public/voice.mp3')],check=True)
    (root/'lengths.json').write_text(json.dumps(spans))
