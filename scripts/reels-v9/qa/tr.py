import sys,glob,subprocess,numpy as np
sys.stdout.reconfigure(encoding="utf-8")
from faster_whisper import WhisperModel
m=WhisperModel("small",device="cpu",compute_type="int8")
for n in sys.argv[1:]:
    f=glob.glob(f"out/reel-v9-{n}-*.mp4")[0]
    a=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",f,"-ac","1","-ar","16000","-f","s16le","-"],capture_output=True).stdout,np.int16).astype(np.float32)/32768
    s,_=m.transcribe(a,language="tr")
    print(n,":"," ".join(x.text.strip() for x in s),flush=True)
