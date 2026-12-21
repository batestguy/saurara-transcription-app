"""P3 local route: download pinned opus-mt-ha-en, export ONNX (optimum),
dynamic-int8 quantize, Python reference translation, dump SPM vocab tables,
inspect ONNX IO. All outputs under T57 scratch + app assets."""
import json, os, shutil, hashlib

SCRATCH = r"D:\SauraraTransciptionApp\.local\T57"  # moved from %TEMP% on C:, 21 Dec 2026
SRC_DIR = os.path.join(SCRATCH, "model-src")
EXPORT_FP32 = os.path.join(SCRATCH, "onnx-fp32")
ASSETS = r"D:\SauraraTransciptionApp\app\android\app\src\main\assets\translation"
REPO = "Helsinki-NLP/opus-mt-ha-en"
REV = "71a171f838d1d6b618a55a31f8ed5c33ecbc47bc"
HAUSA = ("an kwatanta feretin gina ginan da ke yin sararin samaniya honkonk "
         "da ginshiki mai walkiya wanda aka bayyanata gaban ruwan viktoria habo")

os.makedirs(SRC_DIR, exist_ok=True)
os.makedirs(ASSETS, exist_ok=True)

# 1) download pinned files only
from huggingface_hub import snapshot_download
patterns = ["config.json", "generation_config.json", "source.spm", "target.spm",
            "vocab.json", "tokenizer_config.json", "pytorch_model.bin", "model.safetensors"]
snapshot_download(repo_id=REPO, revision=REV, local_dir=SRC_DIR, allow_patterns=patterns)
print("downloaded:", sorted(os.listdir(SRC_DIR)), flush=True)

# 1b) convert pytorch_model.bin -> model.safetensors so transformers loads via torch
bin_path = os.path.join(SRC_DIR, "pytorch_model.bin")
st_path = os.path.join(SRC_DIR, "model.safetensors")
if os.path.exists(bin_path) and not os.path.exists(st_path):
    import torch
    from safetensors.torch import save_file
    raw = torch.load(bin_path, map_location="cpu", weights_only=False)
    sd = {k: v.detach().clone().contiguous() for k, v in raw.items()}
    save_file(sd, st_path, metadata={"format": "pt"})
    print("converted to safetensors:", len(sd), "tensors", flush=True)

# 2) optimum ONNX export (fp32 encoder + merged decoder)
from optimum.exporters.onnx import main_export
if not os.path.exists(os.path.join(EXPORT_FP32, "decoder_model_merged.onnx")):
    main_export(model_name_or_path=SRC_DIR, output=EXPORT_FP32, task="translation")
print("exported:", sorted(os.listdir(EXPORT_FP32)), flush=True)

# 3) dynamic int8 quantization -> assets
from onnxruntime.quantization import quantize_dynamic, QuantType
for name in ["encoder_model.onnx", "decoder_model.onnx"]:
    src = os.path.join(EXPORT_FP32, name)
    dst = os.path.join(ASSETS, name)
    quantize_dynamic(src, dst, weight_type=QuantType.QInt8)
    h = hashlib.sha256(open(dst, "rb").read()).hexdigest()
    print("quantized", name, os.path.getsize(dst), h, flush=True)

# 4) Python reference: tokenize + greedy generate with HF model
from transformers import MarianMTModel, MarianTokenizer
tok = MarianTokenizer.from_pretrained(SRC_DIR)
model = MarianMTModel.from_pretrained(SRC_DIR)
model.eval()
enc = tok(HAUSA, return_tensors="pt")
input_ids = enc["input_ids"][0].tolist()
gen = model.generate(**enc, max_new_tokens=128)
out_ids = gen[0].tolist()
english = tok.decode(out_ids, skip_special_tokens=True)
ref = {"hausa_input": HAUSA, "input_ids": input_ids, "output_ids": out_ids, "english": english}
json.dump(ref, open(os.path.join(SCRATCH, "reference.json"), "w", encoding="utf-8"),
          ensure_ascii=False, indent=2)
print("reference english:", english, flush=True)

# 5) dump SPM piece tables (id, score, piece) for on-device tokenizer
import sentencepiece as spm
from sentencepiece import sentencepiece_model_pb2
for src_name, out_name in [("source.spm", "source-vocab.tsv"), ("target.spm", "target-vocab.tsv")]:
    sp = spm.SentencePieceProcessor(model_file=os.path.join(SRC_DIR, src_name))
    m = sentencepiece_model_pb2.ModelProto()
    m.ParseFromString(sp.serialized_model_proto())
    lines = []
    for i, p in enumerate(m.pieces):
        piece = p.piece.replace("\t", "\\t").replace("\n", "\\n")
        lines.append("%d\t%s\t%s" % (i, repr(float(p.score)), piece))
    open(os.path.join(ASSETS, out_name), "w", encoding="utf-8").write("\n".join(lines))
    print("dumped", out_name, len(lines), flush=True)

# 6) inspect quantized ONNX IO
import onnxruntime as ort
io_info = {}
for name in ["encoder_model.onnx", "decoder_model.onnx"]:
    s = ort.InferenceSession(os.path.join(ASSETS, name), providers=["CPUExecutionProvider"])
    io_info[name] = {
        "inputs": [(i.name, i.shape, i.type) for i in s.get_inputs()],
        "outputs": [(o.name, o.shape, o.type) for o in s.get_outputs()],
    }
json.dump(io_info, open(os.path.join(SCRATCH, "onnx-io.json"), "w", encoding="utf-8"), indent=2)
print(json.dumps(io_info, indent=2)[:4000], flush=True)
print("ALL DONE", flush=True)
