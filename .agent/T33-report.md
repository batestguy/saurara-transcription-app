# T33 - Move Android bits from C: to D:\Android

Answer: yes. All three folders now live under `D:\Android\`, the User settings point there,
and the tools ran from there. Old C: copies are gone; the two downloaded zips are deleted.

## Changed
- `D:\Android\android-studio` - 3270 files, 3545788022 bytes (3.302 GB). `bin\studio64.exe` present.
  Old `C:\Users\TOSHIBA\Android\android-studio` deleted after byte-count match.
- `D:\Android\Sdk` - 548 files, 1479020134 bytes (1.377 GB). Present: `cmdline-tools\latest\bin\sdkmanager.bat`,
  `platform-tools\adb.exe`, `emulator\emulator.exe`, `licenses\`. Old `C:\Users\TOSHIBA\AppData\Local\Android\Sdk` deleted after match.
- `D:\Android\.android` - present including `bin\android-cli.exe`. Old `C:\Users\TOSHIBA\.android` deleted after match
  (see Deviations: a first verification run recreated it on C:, cleaned up and re-verified).
- User-scope environment variables set: `ANDROID_HOME=D:\Android\Sdk`, `ANDROID_SDK_ROOT=D:\Android\Sdk`,
  `ANDROID_USER_HOME=D:\Android\.android`.
- Deleted: `android-studio-rabbit3-patch1-windows.zip` and `commandlinetools-win_latest.zip` in
  `C:\Users\TOSHIBA\AppData\Local\Temp\opencode\android-dl\` - 1681223200 bytes (1603.3 MB) recovered.
  Logs kept (sdkmanager-install.log, -install2.log, -install3.log, sdkmanager-list.txt).
- Appended one dated "Moved to D:" note at the end of `.agent/T29-report.md`.

## Verified
- Before: Studio 3270 files / 3545788022 bytes; Sdk 548 / 1479020134; .android 218 / 270456284.
  D: free 35.63 GB, C: free 61.58 GB.
- Each move: robocopy exit 1 (success), destination file count and total bytes exactly equal to source,
  then source removed. Final `Test-Path` = False for all three old C: paths.
- Env read-back (`[Environment]::GetEnvironmentVariable(name,'User')`):
  `ANDROID_HOME=D:\Android\Sdk` / `ANDROID_SDK_ROOT=D:\Android\Sdk` / `ANDROID_USER_HOME=D:\Android\.android`
- `D:\Android\Sdk\platform-tools\adb.exe version`:
  `Android Debug Bridge version 1.0.41` / `Version 37.0.3-16887417` / `Installed as D:\Android\Sdk\platform-tools\adb.exe`
- `D:\Android\Sdk\emulator\emulator.exe -version`:
  `Android emulator version 37.3.10.0 (build_id 16970787)`
- `sdkmanager.bat --sdk_root=D:\Android\Sdk --version` (with env vars set in-process): `1.1.17205650 (Android CLI)`, exit 0.
- `sdkmanager.bat --sdk_root=D:\Android\Sdk --list_installed`, exit 0:
  `cmdline-tools/latest 24.0.0`, `emulator 37.3.10`, `platform-tools 37.0.3`.
- After that env-set run: `C:\Users\TOSHIBA\.android exists=False` (tool used the D: home).
- Final sizes: Studio 3270 / 3545788022; Sdk 548 / 1479020134; .android 221 / 270456462 (3 small
  analytics/update files added by the tool's own runs, +178 bytes, +3 files vs the copy).
  Total moved: 5295263618 bytes (about 4.93 GB).
- Free space after: C: 68.01 GB (73022685184 bytes), D: 30.69 GB (32956682240 bytes).

## Deviations
- The new package tool fetched its own small helper on its first run from the new location
  ("Downloading Android CLI... Unpacking embedded installation..."). That was the tool's built-in
  bootstrap, not a download I chose; it succeeded, and later runs printed no download banner.
  Counted as within the brief's allowance of 2 network attempts. No zips/images were downloaded.
- First verification run was launched from a shell whose own settings had not yet refreshed, so the
  tool recreated `C:\Users\TOSHIBA\.android`. I deleted that recreated copy and re-ran with the
  settings set inside the same shell: tools ran from D: and C: stayed absent. Lesson: open a fresh
  terminal (or restart apps) after changing User settings, or set them in the shell first.
- `.android` at D: is 3 files / 178 bytes larger than the copied original because the tool wrote its
  own analytics/update-check files during verification. Not a copy mismatch.

## Unproven
- Android Studio GUI was not launched (brief said check existence only, do not launch).
- System image, virtual device, acceleration check and boot test were not run (out of scope here).
- Whether a shell opened before the env change (like this session's) picks up the new User values -
  proven it does NOT; a fresh terminal or app restart is needed. New terminals were not separately tested.

## Resume commands for later (D: paths)
```powershell
$env:ANDROID_HOME='D:\Android\Sdk'; $env:ANDROID_SDK_ROOT='D:\Android\Sdk'; $env:ANDROID_USER_HOME='D:\Android\.android'
# 1. Install the ONE system image (slash form; ~2.3 GB):
& D:\Android\Sdk\cmdline-tools\latest\bin\sdkmanager.bat --sdk_root=D:\Android\Sdk "system-images/android-37.2/google_apis/x86_64"
# 2. Create one AVD:
& D:\Android\Sdk\cmdline-tools\latest\bin\avdmanager.bat create avd -n saurara -k "system-images;android-37.2;google_apis;x86_64" --device "pixel_6"
# 3. Acceleration check:
& D:\Android\Sdk\emulator\emulator.exe -accel-check
# 4. Headless boot check, then stop it:
& D:\Android\Sdk\emulator\emulator.exe -avd saurara -no-snapshot -no-boot-anim -no-window
& D:\Android\Sdk\platform-tools\adb.exe wait-for-device
& D:\Android\Sdk\platform-tools\adb.exe shell getprop sys.boot_completed   # expect 1
& D:\Android\Sdk\platform-tools\adb.exe emu kill
```
