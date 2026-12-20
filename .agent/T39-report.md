# T39 — does a new `saurara` virtual device boot to `sys.boot_completed=1` on this PC?

**Answer: yes.** A new `saurara` device was created, acceleration passed, it booted headless to `sys.boot_completed=1` in 231 seconds of polling (emulator's own log: `Boot completed in 217046 ms`), was stopped cleanly, and still exists for later use.

## Changed
- `D:\Android\.android\avd\saurara.avd\` and `D:\Android\.android\avd\saurara.ini` — created by avdmanager (pixel_6, `system-images;android-37.2;google_apis;x86_64`, ABI x86_64 auto-selected).
- `D:\Android\.android\avd\saurara.avd\config.ini:92` — `hw.ramSize=2G` edited to `hw.ramSize=2048`.
- `C:\Users\TOSHIBA\AppData\Local\Temp\opencode\T39\` — scratch logs only (`avdmanager.log`, `accel-check.log`, `emulator.log`/`.err.log`, `emulator2.log`/`.err.log`, `emulator.pid`).
- `.agent/T39-progress.md` created; `.agent/T39-report.md` created (skeleton step 1) and completed here.
- No files under `D:\Android\Sdk` were edited; no packages installed; no Windows features changed.

## Verified
- Before create, `avdmanager.bat list avd` printed `Available Android Virtual Devices:` with no devices, and `Test-Path D:\Android\.android\avd\saurara.avd` was `False`.
- Create command (with `'n'` piped for any prompt): `avdmanager.bat create avd -n saurara -k "system-images;android-37.2;google_apis;x86_64" --device "pixel_6"` → output `Auto-selecting single ABI x86_64`, exit 0.
- After create, `avdmanager.bat list avd`:
  ```
  Name: saurara
    Device: pixel_6 (Google)
    Path: D:\Android\.android\avd\saurara.avd
    Target: Google APIs (Google Inc.)
            Based on: Android 17.0 ("CinnamonBun") Tag/ABI: google_apis/x86_64
    Sdcard: 512 MB
  ```
- Changed ram line, verified by Select-String: `hw.ramSize=2048`.
- `emulator.exe -accel-check` real output, exit 0:
  ```
  accel:
  0
  WHPX(10.0.22000) is installed and usable.
  accel
  ```
- First headless attempt failed immediately (exit 1): `ERROR | Unknown AVD name [saurara]... HOME is defined but there is no file saurara.ini in $HOME\.android\avd` — see Deviations. Retry with `ANDROID_AVD_HOME=D:\Android\.android\avd` set in that shell only: `emulator.exe -list-avds` then printed `saurara`.
- Headless boot (`-avd saurara -no-snapshot -no-boot-anim -no-window`, started 07:34:22, emulator PID 17272). Polling `adb shell getprop sys.boot_completed` every ~15 s inside one bounded command showed: polls 1–3 `adb.exe: no devices/emulators found`, polls 4–6 `adb.exe: device offline`, polls 7–15 empty, poll 16 at 231 s: `1`.
  ```
  poll#16 elapsed=231s getprop=[1]
  RESULT=boot_completed=1 elapsed=231s polls=16
  ```
  Emulator log tail also recorded `INFO | Boot completed in 217046 ms` and `WHPX on Windows 10.0.22000 detected. / Windows Hypervisor Platform accelerator is operational`.
- Stop: `adb.exe emu kill` → `OK: killing emulator, bye bye` / `OK`, exit 0. Immediately after, one helper process remained (`emulator -kill 6724 -sleep 20`); after waiting it was gone. Final check (07:39:50): `none - no emulator/qemu processes`; `adb devices` listed none. No process was task-killed.
- AVD still exists for later use: `Test-Path ...\saurara.avd\config.ini` = `True`, ram line still `hw.ramSize=2048`, and `emulator.exe -list-avds` (with `ANDROID_AVD_HOME` set in shell) printed `saurara`.

## Deviations
- First boot attempt: emulator does not search `ANDROID_USER_HOME` for the `.ini`; its own error lists the search order `$ANDROID_AVD_HOME`, `$ANDROID_SDK_HOME\avd`, `$HOME\.android\avd`. Retry set `ANDROID_AVD_HOME=D:\Android\.android\avd` in that shell only (no user-env or Windows change). Later launches from a fresh window will need the same setting pointing at `D:\Android\.android\avd`, unless HOME is set to `D:\Android`.
- `adb wait-for-device` was not run as a separate blocking call; the bounded polling loop covered the same wait (no devices → offline → empty → `1`) with a 9-minute command cap inside the brief's 15-minute cap. Boot finished at 231 s, well inside the cap.
- The 16 getprop polls ran inside one scripted polling command, so they are reported as 16 polls rather than 16 separate tool steps.

## Unproven
- A second (warm/snapshot) boot, windowed boot, and any UI interaction were not tried — this run used `-no-snapshot -no-window` for a cold headless boot only.
- Speed, battery, and foreground-service behaviour on the emulator were not tested (real phone remains the gate for those, per AGENTS.md).
- Whether a fresh PowerShell window without `ANDROID_AVD_HOME` set can find the device was not tested; as noted above, it cannot by the emulator's documented search order unless HOME points at `D:\Android`.
