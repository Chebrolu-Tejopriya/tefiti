"""Render lines offline using Kokoro-82M v1.0. Run from .voice-work."""
import json, wave
from pathlib import Path
import numpy as np
import onnx, onnxruntime as ort

# Expose the acoustic model's duration predictions for sample-synchronous speech.
graph=onnx.load('model_quantized.onnx')
graph.graph.output.append(onnx.helper.make_tensor_value_info('/encoder/Round_output_0',onnx.TensorProto.FLOAT,None))
opt=ort.SessionOptions()
opt.intra_op_num_threads=4
session=ort.InferenceSession(graph.SerializeToString(),opt,providers=['CPUExecutionProvider'])
vocab=json.loads(Path('tokenizer.json').read_text(encoding='utf8'))['model']['vocab']
lines=[
 'wɛn ðə ɹˈif ɡˌOz kwˈIət, lˈɪsən hˈɪɹ. ðə hˈɑɹt stˌɪl nˈOz ðə wˈA.',
 'I wəz ɡˌOɪŋ tə ɹˈAs ðæt wˈAv. ðɛn I nˈOtɪst ɪt hæd ə dˈɔɹ!',
 'hˈɪɹ ðæt? ˈivən ðə stˈɔɹm tˌAks ə bɹˈɛθ. ˈiz ðə sˈAl.'
]
def shape(c):
    for i,group in [(0,' .,!?'),(21,'pbm'),(18,'fv'),(7,'wʊu'),(8,'Oɔ'),(6,'iɪ'),(2,'ɑæI'),(4,'Aɛəʌ'),(13,'ɹ'),(15,'szʃ'),(19,'dtln')]:
        if c in group:return i
    return 12

cues=[]
for i,line in enumerate(lines):
    def style(name):
        return np.fromfile(name+'.bin',dtype=np.float32).reshape(-1,256)[[len(line)-1]]
    voice=.65*style('af_heart')+.35*style('bf_emma') if i==0 else .68*style('am_michael')+.32*style('am_fenrir')
    ids=np.array([[0]+[vocab[c] for c in line]+[0]],dtype=np.int64)
    sound,dur=session.run(None,{'input_ids':ids,'style':voice,'speed':np.array([[.87,1.03,.94][i]],np.float32)})
    samples=sound.ravel()
    durations=np.maximum(1,dur.ravel())
    print(i,len(samples),durations.sum(),len(durations),len(line)+2,flush=True)
    assert len(durations)==len(line)+2
    ms=1000*len(samples)/24000/durations.sum()
    timeline=[]
    at=0
    for c,n in zip(' '+line+' ',durations):
        if c not in 'ˌˈ' and (not timeline or timeline[-1][1]!=shape(c)):
            timeline.append([round(float(at*ms)),shape(c)])
        at+=n
    # Exclude silent tails predicted for punctuation and sustained vowels.
    active=np.flatnonzero(np.abs(samples)*28800/max(abs(samples))>=100)/24
    gaps=[(active[k],active[k+1]) for k in np.flatnonzero(np.diff(active)>145)]
    gaps.append((active[-1],len(samples)/24))
    for lo,hi in gaps:
        timeline=[pair for pair in timeline if not lo<=pair[0]<=hi]
        timeline.append([round(float(lo)),0])
    timeline.sort()
    cues.append(timeline)
    with wave.open(f'line{i}.wav','wb') as audio:
        audio.setparams((1,2,24000,0,'NONE',''))
        audio.writeframes((samples*(28800/max(abs(samples)))).astype('<i2').tobytes())
Path('cues.ts').write_text('export const cues='+json.dumps(cues)+'\n')
