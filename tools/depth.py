"""Infer camera-space depth from the selected local portraits. No video diffusion model."""
from pathlib import Path
import sys
import numpy as np
import torch
from PIL import Image
from transformers import AutoImageProcessor, AutoModelForDepthEstimation
from scipy.ndimage import gaussian_filter

root=Path(__file__).resolve().parent.parent
depth=root/'build/depth'
depth.mkdir(parents=True,exist_ok=True)
device='cuda' if '--cuda' in sys.argv else 'cpu'
torch.set_num_threads(5)
processor=AutoImageProcessor.from_pretrained(sys.argv[1],local_files_only=True)
model=AutoModelForDepthEstimation.from_pretrained(sys.argv[1],local_files_only=True).to(device).eval()
for name in ['daiyu_book','baoyu_book','baochai_book',*map(str,range(3,13))]:
    img=Image.open(root/f'public/{name}.webp').convert('RGB')
    batch=processor(images=img,return_tensors='pt').to(device)
    with torch.inference_mode():
        predicted=model(**batch).predicted_depth
        values=torch.nn.functional.interpolate(predicted.unsqueeze(1),size=(240,192),mode='bicubic',align_corners=False)[0,0].cpu().numpy()
    values=gaussian_filter(values,1.25)
    lo,hi=np.quantile(values,[.015,.987])
    np.save(depth/f'{name}.npy',values)
    np.clip((values-lo)/(hi-lo),0,1).astype('<f4').tofile(depth/f'{name}.f32')
    print(name,values.shape,float(lo),float(hi),flush=True)
