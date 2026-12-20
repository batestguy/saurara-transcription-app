# Translation model export (opus-mt-ha-en -> int8 ONNX)

These two scripts document how the phone's translation model files were produced for probe P3
(.agent/T57-report.md). Run inside a Python 3.12 venv with torch (CPU), optimum[onnxruntime],
sentencepiece and huggingface_hub installed:

1. export_and_reference.py - downloads the pinned Helsinki-NLP/opus-mt-ha-en checkpoint, converts
   to ONNX, applies dynamic int8 quantization, prints a fp32 reference translation, dumps the
   SentencePiece vocab tables and inspects the ONNX inputs/outputs.
2. fix_vocab.py - remaps the SentencePiece vocab tables to the model's token ids.

Paths inside the scripts point at this machine's temp scratch and the repo asset folder; adjust
them before running elsewhere. Outputs (encoder/decoder onnx, vocab tsv) are gitignored and rebuilt
by running these scripts; only the scripts themselves are committed.
