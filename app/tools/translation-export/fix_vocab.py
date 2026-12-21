import json, os
import sentencepiece as spm
from sentencepiece import sentencepiece_model_pb2

SCRATCH = r"D:\SauraraTransciptionApp\.local\T57"  # moved from %TEMP% on C:, 21 Dec 2026
SRC = os.path.join(SCRATCH, "model-src")
ASSETS = r"D:\SauraraTransciptionApp\app\android\app\src\main\assets\translation"

vocab = json.load(open(os.path.join(SRC, "vocab.json"), encoding="utf-8"))
print("vocab size", len(vocab))

for src_name, out_name in [("source.spm", "source-vocab.tsv"), ("target.spm", "target-vocab.tsv")]:
    sp = spm.SentencePieceProcessor(model_file=os.path.join(SRC, src_name))
    m = sentencepiece_model_pb2.ModelProto()
    m.ParseFromString(sp.serialized_model_proto())
    rows = []
    missing = 0
    for p in m.pieces:
        mid = vocab.get(p.piece)
        if mid is None:
            missing += 1
            continue
        piece = p.piece.replace("\t", "\\t").replace("\n", "\\n")
        rows.append((mid, float(p.score), piece))
    rows.sort()
    with open(os.path.join(ASSETS, out_name), "w", encoding="utf-8") as f:
        for mid, score, piece in rows:
            f.write("%d\t%s\t%s\n" % (mid, repr(score), piece))
    print(out_name, "rows", len(rows), "missing", missing)

# verify: encode the test sentence with spm pieces -> map via vocab == reference input_ids
ref = json.load(open(os.path.join(SCRATCH, "reference.json"), encoding="utf-8"))
sp = spm.SentencePieceProcessor(model_file=os.path.join(SRC, "source.spm"))
pieces = sp.encode_as_pieces(ref["hausa_input"])
ids = [vocab[p] for p in pieces]
print("pieces==ref_ids:", ids == ref["input_ids"])
print("sp pieces tail:", pieces[-3:], "ids tail:", ids[-3:])
# detokenize reference output ids via target pieces id->piece
inv = {v: k for k, v in vocab.items()}
text = "".join(inv[i] for i in ref["output_ids"][1:]).replace("▁", " ")
print("detok:", text[:120])
