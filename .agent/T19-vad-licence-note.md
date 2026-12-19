# Silero VAD licence note — 19 Dec 2026 (T19)

## 1. Licence text, quoted

Repository LICENSE file: `LICENSE` at https://github.com/snakers4/silero-vad/blob/master/LICENSE
Raw URL fetched 2026-12-19: https://raw.githubusercontent.com/snakers4/silero-vad/master/LICENSE

> MIT License
>
> Copyright (c) 2020-present Silero Team
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.

README licence line (https://raw.githubusercontent.com/snakers4/silero-vad/master/README.md, accessed 2026-12-19):

> Published under permissive license (MIT) Silero VAD has zero strings attached - no telemetry, no keys, no registration, no built-in expiration, no keys or vendor lock.

## 2. The CC BY-NC claim

Same README, first badge line:

> `[![License: CC BY-NC 4.0](https://img.shields.io/badge/License-MIT-lightgrey.svg?style=for-the-badge)](https://github.com/snakers4/silero-vad/blob/master/LICENSE)`

FACT: alt/link text says "CC BY-NC 4.0"; the badge image URL says "License-MIT"; the link target is the repo LICENSE file (MIT text above). So the conflict is within this one line on the README page itself, not a separate model page found so far.

## 3. Model file terms

Wiki "Version history and Available Models" (https://github.com/snakers4/silero-vad/wiki/Version-history-and-Available-Models, accessed 2026-12-19): lists versions (latest v6.3, 2026-11-23) and an Available models table (`silero_vad`, ~260K params). FACT: no licence, terms, NOTICE, or CC BY-NC statement was found on that page in the fetched text.

Package metadata: `pyproject.toml` (https://raw.githubusercontent.com/snakers4/silero-vad/master/pyproject.toml, accessed 2026-12-19):

> name = "silero-vad"
> version = "6.3"
> classifiers = [
>     "Development Status :: 5 - Production/Stable",
>     "License :: OSI Approved :: MIT License",
>     ...

FACT: no separate `license =` SPDX field and no model-weights NOTICE was found in that file. INFERENCE: the classifier is a package-level MIT statement, consistent with LICENSE/README-body/badge-image.

## 4. Verdict under the project gate

**Allowed — on the publisher's shipped licence text.**

Reason (project rule): AGENTS.md licence gate allows MIT and refuses non-commercial licences; AGENTS.md Silero line says resolve against LICENSE text. The LICENSE file is full MIT granting use/copy/modify/publish/distribute/sublicense/sell (quoted §1); README body says "Published under permissive license (MIT)"; badge image URL says License-MIT and links to that LICENSE; pyproject classifier says MIT.

The only CC BY-NC token found today is the badge *alt text* "License: CC BY-NC 4.0" in the same README line whose image and link are MIT. INFERENCE: stale/incorrect alt text, not a controlling licence grant — but see §5, this was not confirmed by the publisher.

## 5. What only a human could resolve

1. Written confirmation from Silero (hello@silero.ai per README/pyproject) that the CC BY-NC alt text is an error and MIT covers the shipped model weights (JIT/ONNX), not only code — LICENSE says "Software" with no code/weights split found on pages fetched.
2. At bundle time: pin exact checkpoint/version (v6.3 seen 19 Dec 2026), and licence-check the exact files actually shipped (including sherpa-onnx export provenance, outside this 4-request check).
3. A formal licence scan before Phase 1 bundling, per project audit practice.

## Still unverified

No model files downloaded (brief forbids); no NOTICE inside model package checked; silero-models/docs pages beyond wiki models page not fetched (budget: 4 of 5 requests used). Publisher intent behind CC BY-NC alt text unconfirmed.
