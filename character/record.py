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
import re
root=Path(__file__).resolve().parent
dialogue=re.findall(r"'([A-Za-z ]+\|[^']+)'",(root.parent/'story.ts').read_text(encoding='utf8'))
dialogue+=['Moana|The fleet is safe now, Maui. I have to do this part alone.','Te Fiti|Can you hear it now?','Tala|Stay close, child. I’ll wait if you fall behind.','Moana|What do I ask of him?']
lines=(root/'voices.ipa').read_text(encoding='utf-8-sig').strip().splitlines()
assert len(dialogue)==len(lines),(len(dialogue),len(lines))
for line in lines:
    assert set(line)<=vocab.keys(),set(line)-vocab.keys()
def shape(c):
    for i,group in [(0,' .,!?'),(21,'pbm'),(18,'fv'),(7,'wʊu'),(8,'Oɔ'),(6,'iɪ'),(2,'ɑæI'),(4,'Aɛəʌ'),(13,'ɹ'),(15,'szʃ'),(19,'dtln')]:
        if c in group:return i
    return 12

cues={}
frames=[]
start=0
for i,line in enumerate(lines):
    def style(name):
        return np.fromfile(name+'.bin',dtype=np.float32).reshape(-1,256)[[len(line)-1]]
    actor=dialogue[i].split('|')[0]
    v,speed={'Tala':(.42,.88),'Moana':(.95,1.01),'Child':(.81,1.13),'Te Fiti':(.16,.82),'Maui':(-.78,.98),'Keeper':(-.19,.90)}[actor]
    voice=v*style('af_heart')+(1-v)*style('bf_emma') if v>0 else -v*style('am_michael')+(1+v)*style('am_fenrir')
    ids=np.array([[0]+[vocab[c] for c in line]+[0]],dtype=np.int64)
    sound,dur=session.run(None,{'input_ids':ids,'style':voice,'speed':np.array([speed],np.float32)})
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
    if actor=='Child':
        samples=np.interp(np.arange(0,len(samples),1.12),np.arange(len(samples)),samples)
        timeline=[[round(at/1.12),shape] for at,shape in timeline]
    cues[dialogue[i]]=[round(start/24),round(len(samples)/24),timeline]
    frames.append((samples*(28300/max(abs(samples)))).astype('<i2').tobytes())
    frames.append(bytes(24000))
    start+=len(samples)+12000
with wave.open(str(root/'journey.wav'),'wb') as audio:
    audio.setparams((1,2,24000,0,'NONE',''))
    audio.writeframes(b''.join(frames))
(root/'journey.ts').write_text('export const journey:Record<string,[number,number,number[][]]>='+json.dumps(cues)+'\n')

