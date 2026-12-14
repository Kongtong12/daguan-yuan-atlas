"""Offline, CUDA-only LTX-Video image-conditioned diffusion and VP9 mastering.

The T5 pass is separate from denoising. Text embeddings and diffusion latents
are cached in build/, outside the website. No network is used at inference.
"""

import argparse
import gc
import hashlib
import json
import logging
from pathlib import Path
import time

import cv2
import numpy as np
from PIL import Image
import torch
from safetensors.torch import load_file, save_file
from shots import scenes, NEGATIVE
from seamless import master, save_json

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "build"
CACHE = BUILD / "forge"
PLATES = ROOT / "originals/scenes"
OUT = ROOT / "public/movies"
MODEL = "Lightricks/LTX-Video-0.9.5"
REVISION = "e58e28c39631af4d1468ee57a853764e11c1d37e"
T5 = "t5xxl_fp8_e4m3fn.safetensors"
DTYPE = torch.bfloat16
FPS = 24


def sha(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 21), b""):
            h.update(chunk)
    return h.hexdigest()


def clear():
    gc.collect()
    torch.cuda.empty_cache()


def memory():
    return round(torch.cuda.mem_get_info()[0] / (1 << 20))


def embed_path(text):
    return CACHE / (
        hashlib.sha256((MODEL + T5 + text).encode()).hexdigest() + ".safetensors"
    )


@torch.inference_mode()
def encode(path):
    """Stream T5 blocks in order. All prompts share one pass over FP8 weights."""
    from transformers import T5EncoderModel, T5Tokenizer, T5Config

    texts = [s.prompt for s in scenes.values()] + [NEGATIVE]
    texts = [t for t in texts if not embed_path(t).exists()]
    if not texts:
        return
    tokenizer = T5Tokenizer.from_pretrained(path / "tokenizer", local_files_only=True)
    config = T5Config.from_pretrained(path / "text_encoder", local_files_only=True)
    with torch.device("meta"):
        model = T5EncoderModel(config).eval()
    weights = load_file(str(path / T5))
    model.load_state_dict(weights, assign=True, strict=True)
    tokens = tokenizer(
        texts,
        padding="max_length",
        max_length=256,
        truncation=True,
        return_tensors="pt",
    )
    mask = tokens.attention_mask.bool().cuda()

    # Materialize one block in bf16, then discard it. No second copy of T5 in RAM.
    def stage(layer, inputs):
        layer.to(device="cuda", dtype=DTYPE)

    def release(layer, inputs, output):
        layer.to("meta")

    for item in [
        model.encoder.embed_tokens,
        *model.encoder.block,
        model.encoder.final_layer_norm,
    ]:
        item.register_forward_pre_hook(stage)
        item.register_forward_hook(release)
    logging.info(
        "T5-XXL %s -> bf16 layerwise, %d prompts, free=%d MiB", T5, len(texts), memory()
    )
    output = model(
        input_ids=tokens.input_ids.cuda(), attention_mask=mask
    ).last_hidden_state
    if not torch.isfinite(output).all():
        raise ValueError("T5 nonfinite")
    for i, text in enumerate(texts):
        save_file(
            {
                "embedding": output[i : i + 1].cpu().contiguous(),
                "mask": mask[i : i + 1].cpu().contiguous(),
            },
            str(embed_path(text)),
        )
    logging.info("Prompt cache complete")


def embeddings(text):
    inputs = {}
    for prefix, caption in [("", text), ("negative_", NEGATIVE)]:
        a = load_file(str(embed_path(caption)))
        inputs[prefix + "prompt_embeds"] = a["embedding"].cuda()
        inputs[prefix + "prompt_attention_mask"] = a["mask"].cuda()
    return inputs


def pipeline(path, tile):
    import diffusers
    from diffusers import LTXConditionPipeline

    logging.info(
        "Loading %s@%s diffusers=%s, bf16, CPU offload, VAE tile=%d",
        MODEL,
        REVISION,
        diffusers.__version__,
        tile,
    )
    pipe = LTXConditionPipeline.from_pretrained(
        str(path),
        text_encoder=None,
        tokenizer=None,
        local_files_only=True,
        torch_dtype=DTYPE,
        low_cpu_mem_usage=True,
    )
    pipe.enable_model_cpu_offload(device="cuda")

    # This pipeline first uses the VAE to encode reference frames. Free it
    # *before* transferring the transformer, then let Accelerate page it back.
    def before_transformer(module, inputs):
        if pipe.vae.device.type == "cuda":
            pipe.vae.to("cpu")
            torch.cuda.empty_cache()

    pipe.transformer.register_forward_pre_hook(before_transformer)
    pipe.vae.enable_tiling(
        tile_sample_min_height=tile,
        tile_sample_min_width=tile,
        tile_sample_stride_width=tile - 64,
        tile_sample_stride_height=tile - 64,
        tile_sample_min_num_frames=128,
        tile_sample_stride_num_frames=120,
    )
    pipe.vae.use_framewise_decoding = True
    pipe.set_progress_bar_config(disable=True)
    return pipe


def rgb(frame):
    return np.uint8(np.clip(np.rint(frame * 255), 0, 255))


@torch.inference_mode()
def generate(pipe, shot, args, seed):
    from diffusers.pipelines.ltx.pipeline_ltx_condition import LTXVideoCondition

    count = args.frames
    inputs = [shot.first]
    steps = args.steps
    refs = [Image.open(PLATES / (key + ".png")).convert("RGB") for key in inputs]
    conditions = [
        LTXVideoCondition(image=im, frame_index=i * (count - 1), strength=1.0)
        for i, im in enumerate(refs)
    ]
    record = dict(
        model=MODEL,
        revision=REVISION,
        pipeline="LTXConditionPipeline",
        device=torch.cuda.get_device_name(),
        torch=torch.__version__,
        precision="bf16",
        inputs={key: sha(PLATES / (key + ".png")) for key in inputs},
        keyframes=[c.frame_index for c in conditions],
        seed=seed,
        inference_frames=count,
        steps=steps,
        size=[args.width, args.height],
        guidance=args.guidance,
        noise=args.noise,
        schedule_steps=steps,
        vae_tile=args.tile,
        prompt=shot.prompt,
        negative=NEGATIVE,
    )
    logging.info("%s start %s", shot.name, json.dumps(record))
    started = time.monotonic()
    torch.cuda.reset_peak_memory_stats()

    def progress(pipe, i, tensor, values):
        if i == 0 or (i + 1) % 4 == 0 or i + 1 == record["steps"]:
            torch.cuda.synchronize()
            logging.info(
                "%s diffusion %d/%d t=%.2f %ds peak=%.0f MiB",
                shot.name,
                i + 1,
                record["steps"],
                tensor.item(),
                time.monotonic() - started,
                torch.cuda.max_memory_allocated() / 2**20,
            )
        return values

    generated = pipe(
        conditions=conditions,
        width=args.width,
        height=args.height,
        frame_rate=FPS,
        num_frames=count,
        num_inference_steps=steps,
        guidance_scale=args.guidance,
        image_cond_noise_scale=args.noise,
        decode_timestep=0.025,
        decode_noise_scale=0.012,
        generator=torch.Generator("cuda").manual_seed(seed),
        callback_on_step_end=progress,
        output_type="np",
        **embeddings(shot.prompt),
    ).frames[0]
    if (
        generated.shape != (count, args.height, args.width, 3)
        or not np.isfinite(generated).all()
    ):
        raise RuntimeError(f"Bad diffusion output {generated.shape}")
    record["peak_mib"] = round(torch.cuda.max_memory_allocated() / 2**20)
    record["inference_seconds"] = round(time.monotonic() - started, 2)
    logging.info(
        "%s decoded in %.1fs, peak=%d MiB",
        shot.name,
        record["inference_seconds"],
        record["peak_mib"],
    )
    frames = rgb(generated)
    record["diffusion_sha256"] = hashlib.sha256(frames.tobytes()).hexdigest()
    np.save(CACHE / (shot.name + ".npy"), frames)
    save_json(CACHE / (shot.name + ".take.json"), record)
    master(frames, shot, refs[0], record)


def main():
    parser = argparse.ArgumentParser(__doc__)
    parser.add_argument(
        "shots", nargs="*", help="film IDs or xiao, yi, heng, gardens, all"
    )
    parser.add_argument(
        "--model-dir", type=Path, default=Path("/tmp/daguan-render/ltx")
    )
    parser.add_argument("--encode", action="store_true")
    parser.add_argument("--frames", type=int, default=121)
    parser.add_argument("--remaster", action="store_true")
    parser.add_argument(
        "--replay", type=Path, help="Read selected take parameters from a credits.json"
    )
    parser.add_argument("--replace", action="store_true")
    parser.add_argument("--width", type=int, default=832)
    parser.add_argument("--height", type=int, default=480)
    parser.add_argument("--steps", type=int, default=36)
    parser.add_argument("--tile", type=int, default=544)
    parser.add_argument("--guidance", type=float, default=3.0)
    parser.add_argument("--noise", type=float, default=0.08)
    parser.add_argument("--seed", type=int, default=21618)
    args = parser.parse_args()
    CACHE.mkdir(exist_ok=True, parents=True)
    OUT.mkdir(exist_ok=True, parents=True)
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
        handlers=[
            logging.FileHandler(BUILD / "video-forge.log"),
            logging.StreamHandler(),
        ],
    )
    torch.set_num_threads(4)
    cv2.setNumThreads(3)
    if not args.remaster:
        if not torch.cuda.is_available() or not torch.cuda.is_bf16_supported():
            raise RuntimeError("CUDA bf16 required for this offline forge")
        logging.info(
            "%s free=%d MiB torch=%s",
            torch.cuda.get_device_name(),
            memory(),
            torch.__version__,
        )
        encode(args.model_dir)
        clear()
    if args.encode:
        return
    queue = []
    for arg in args.shots:
        matching = [
            name
            for name in scenes
            if name == arg
            or arg == "all"
            or (arg in ["xiao", "yi", "heng"] and name.startswith(arg + "_"))
            or (arg == "gardens" and not name.startswith(("xiao_", "yi_", "heng_")))
        ]
        if not matching:
            parser.error(f"unknown {arg}")
        queue.extend(matching)
    if not queue:
        parser.error("Specify shots or --encode")
    takes = json.loads(args.replay.read_text()) if args.replay else {}
    pipe = None
    tile = None
    for name in dict.fromkeys(queue):
        shot = scenes[name]
        if args.remaster:
            record = json.loads((CACHE / (name + ".take.json")).read_text())
            frames = np.load(CACHE / (name + ".npy"))
            assert (
                hashlib.sha256(frames.tobytes()).hexdigest()
                == record["diffusion_sha256"]
            )
            master(
                frames,
                shot,
                Image.open(PLATES / (shot.first + ".png")).convert("RGB"),
                record,
            )
            continue
        if not args.replace and (OUT / (name + ".webm")).exists():
            record = json.loads((OUT / "credits.json").read_text())[name]
            if record["sha256"] == sha(OUT / (name + ".webm")) and all(
                sha(PLATES / (p + ".png")) == h for p, h in record["inputs"].items()
            ):
                logging.info("Checked and skipped %s", name)
                continue
        settings = argparse.Namespace(**vars(args))
        seed = args.seed + list(scenes).index(name)
        if args.replay:
            take = takes[name]
            assert take["prompt"] == shot.prompt and take["negative"] == NEGATIVE
            assert take["revision"] == REVISION
            assert all(
                sha(PLATES / (k + ".png")) == h for k, h in take["inputs"].items()
            )
            seed = take["seed"]
            settings.steps = take["schedule_steps"]
            settings.frames = take["inference_frames"]
            settings.tile = take["vae_tile"]
            settings.guidance = take["guidance"]
            settings.noise = take["noise"]
            settings.width, settings.height = take["size"]
        if tile != settings.tile:
            del pipe
            clear()
            tile = settings.tile
            pipe = pipeline(args.model_dir, tile)
        clear()
        generate(pipe, shot, settings, seed)


if __name__ == "__main__":
    try:
        main()
    except Exception:
        logging.exception("Forge stopped")
        raise
