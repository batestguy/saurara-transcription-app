# T36 — Android 37.2 system image under D:\Android\Sdk, verified installed?

Answer: yes. The image is downloaded, installed under `D:\Android\Sdk`, and listed by
`sdkmanager --list_installed` as version 8.0.0. One download attempt only.

## Changed
- `D:\Android\Sdk\system-images\android-37.2\google_apis\x86_64\` — created by sdkmanager.
  53 files, 8,823,425,825 bytes (8,414.7 MB) total. Largest: `system.img` 8,203 MB,
  `vendor.img` 116 MB, `kernel-ranchu` 22.65 MB, `NOTICE.txt` 20.13 MB,
  `encryptionkey.img` 18 MB, `ramdisk.img` 2.22 MB, plus `package.xml` and `source.properties`.
  Full listing command in Verified below.
- `.agent/T36-progress.md` — progress lines 06:30–06:52.
- `.agent/T36-report.md` — this report.
- Scratch logs (outside repo, allowed): `C:\Users\TOSHIBA\AppData\Local\Temp\opencode\T36\`
  (`list_installed_before.txt`, `list_installed_after.txt`, `install_attempt1.txt`).
- Nothing else in the repo was written. No AVD created, emulator not run, no commit/push.
  (`git status` at preflight also showed a pre-existing ` M .agent/T17-report.md` — not mine.)

## Verified
- Before: `Get-PSDrive C,D` — C: free 70.26 GB, D: free 30.65 GB.
- `D:\Android\Sdk\cmdline-tools\latest\bin\sdkmanager.bat` exists: True. `licenses` exists: True. `D:\Android\Sdk\system-images` exists: False (as T33 said).
- `java -version`: openjdk 17.0.20.1 (Temurin).
- `git status --short`: ` M .agent/T17-report.md` (pre-existing, not mine), `?? .agent/T36-report.md`.

- `--list_installed` before install (exit 0):
  `cmdline-tools/latest 24.0.0`, `emulator 37.3.10`, `platform-tools 37.0.3` — no system image.
- Install attempt 1 started 06:31 in background (`sh_291ef1fd7001YYk5YGzFCW4J77`, pwsh PID 912).
  The shim runs `android-cli` (PID 17036, established TLS to Google 142.251.144.7:443, CPU rising).
  No progress % printed to the log yet beyond the deprecation banner.
- Polls: D: free 30.65 → 30.34 → 30.32 → 29.98 GB (dropping, download in progress);
  C: free 70.26 → 70.26 GB (unchanged). No large partial file visible yet under
  `D:\Android\Sdk\system-images` (does not exist yet), `.sdk` objects, or `%TEMP%` —
  staging location not yet identified; will re-check at extraction.

- `source.properties` in the installed folder: `Pkg.Revision=8`,
  `AndroidVersion.ApiLevel=37.2`, `SystemImage.Abi=x86_64`, `SystemImage.TagId=google_apis`.
- `--list_installed` after install (exit 0), real output lines:
  ```
  Installed packages:
    cmdline-tools/latest                                  unknown   ->        24.0.0  Android SDK Command-line Tools (latest)
    emulator                                              37.3.10                     Android Emulator
    platform-tools                                        37.0.3                      Android SDK Platform-Tools
    system-images/android-37.2/google_apis/x86_64         8.0.0                       Google APIs Intel x86_64 Atom System Image
  ```
- Disk space: before C: free 70.26 GB, D: free 30.65 GB. After: C: free 70.37 GB
  (75,563,597,824 bytes — did not shrink), D: free 22.54 GB (24,207,147,008 bytes).
  Net D: drop ≈ 8.11 GB, matching the 8.4 GB installed image (minus small other D: activity).
- Leftover partials: none. Search of `D:\Android\Sdk` for `*.temp`, `*.zip`, `*.part` returned
  nothing. The tool's own staging folder `D:\Android\Sdk\.sdk\` now holds only two small
  objects files (458,710 and 523 bytes), `refs`, a 0-byte `lock`, and empty `arch`/`unzips`
  directories. The 2,393.2 MB staging archive at `.sdk\arch\3bb0633a…` was removed by the
  tool when it finished (D: free rose ~2.2 GB at cleanup).

## Deviations
- The background shell wrapper was killed by its 600-second tool timeout at 06:44 (exit 143),
  but the `android-cli` child process survived as an orphan and finished the install itself
  (extraction phase, CPU-bound, no network). So there was only **one** download attempt and
  no resume was needed. Cost: the install command's own final stdout/exit code was lost
  (the log file holds only the deprecation banner; the pipe died with the wrapper).
  Install verified afterwards by folder contents + `--list_installed` instead.
- Brief estimated the image at ~1.5–2 GB. Actual: 2,393.2 MB downloaded archive,
  8,414.7 MB installed (mostly the 8,203 MB `system.img`). D: free drop (~8.11 GB net) is
  larger than the brief's expectation but well within the ~30.6 GB available.
- Staging stayed inside the allowed area: download archive and unzip staging were under
  `D:\Android\Sdk\.sdk\` on D:. No files >10 MB appeared in `%TEMP%` on C:, and C: free
  space did not shrink. (During the run, logical sizes under `.sdk\unzips` looked small
  because the tool streamed/moved files into the final `system-images` folder; the final
  sizes above are measured on the installed folder.)
- Request cap: the tool printed no progress or chunk counts (no `%` lines in the log), so
  distinct URL fetches could not be counted from its output. One TLS connection to Google
  (142.251.144.7:443) was observed during download. No other network use by me.
- Steps: ~25 shell calls including polling (brief target ~20); polling was needed because
  the wrapper timeout hid completion. No searching was done.

## Unproven
- The install command's own exit code and final success line (lost with the killed wrapper —
  see Deviations). Success is proven by the installed files and `--list_installed`, not by
  the command's exit status.
- Whether the image actually boots — no AVD created and emulator not run (out of scope here,
  separate tickets). Acceleration (WHPX) also still untested.
- Exact number of HTTP requests/chunks sdkmanager made (not printed by the tool).
