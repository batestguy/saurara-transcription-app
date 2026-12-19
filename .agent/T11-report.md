## Changed
- `README.md:1-20` — wrote the product description, Phase 0 status, document inventory, and relative links.
- `README.md:22-40` — added the shared-contract rules, pending owner actions, unverified-item pointers, next phase, licence, privacy, and cost.
- `.agent/T11-progress.md:1-26` — logged each work unit.
- `.agent/T11-report.md:1-27` — recorded findings and checks incrementally.

## Verified
- `Saurara.txt:3, 5-19, 44-50, 56-76, 356-367` supports the two-product description, shared-contract rules, Phase 0 status and Phase 1 order, offline/privacy limits, and descriptive-only scope.
- `AGENTS.md:14-15, 35-48, 109-121` confirms there is no code yet, the public-repository privacy rules, and the owner setup items; it also confirms the README is a Phase 0 deliverable.
- `DECISIONS.md:3, 37-45, 57-75, 113-130` dates the decision record to 17 December 2026, confirms the host and account/device setup remain pending, and names the single state-file choice as pending; section 10 lists the unverified items.
- `LICENCE-AUDIT.md:1-5, 68-70` labels the audit a starter and says it is not a fresh external check; it must not be described as complete.
- `shared/transcript-export.md:3-4, 8-13, 55-61, 80-89, 143-153` confirms the export is the products' only link, major-version mismatches are rejected, minor versions warn, and missing roles/language tags are reported rather than inferred.
- `shared/edit-log.md:3-13, 18-27, 86-90` confirms the edit-log export uses one shared shape, follows the same version warning/rejection rule, and may contain sensitive text.
- `LICENSE:2-4` identifies Apache License 2.0.
- A `glob("**/*", hidden=true)` listing returned every README target: the root documents and licence, both contract prose/schema pairs, and `.agent/`; it showed no root `README.md` yet, matching `DECISIONS.md:120-126`.
- The first README section uses the checked decision date and states that application code does not yet exist; its inventory contains only paths returned by the listing.
- The second README section states the version and missing-data rules from the contracts, preserves the owner and unverified status from `DECISIONS.md`, and links the Phase 1 gate to `Saurara.txt`.
- Final `read("README.md")` showed the complete file at lines 1-40. `grep("app/|insights/|TODO(source)")` returned no matches; the owner-action search returned only lines 28-30, where quota is marked unverified and device/host setup is listed as pending.
- `grep("10\\. Open risks carried into later phases", path="DECISIONS.md")` found the linked section heading at line 97. All local file-link targets appeared in the earlier `glob("**/*", hidden=true)` listing.

## Deviations

- I continued past the two-thirds checkpoint in `.agent/T11-brief.md:68-74` through units 11–12 to finish the remaining README content and checks; all source documents had already been read. No factual claim or caveat was cut. The inventory lead-in was tightened to cover `.agent/` accurately.

## Unproven
- Hugging Face setup and quota, device and emulator setup, static-host choice, the state-file name, and the open checks in `DECISIONS.md` section 10 remain unverified.
- GitHub rendering and actual link navigation were not tested. No build or code tests were run for this documentation-only task. No `TODO(source)` markers remain.
