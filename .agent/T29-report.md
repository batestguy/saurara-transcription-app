# T29 - Android emulator from zip, no installer - STOPPED at owner request

Owner instruction 19 Dec 2026 ~18:02: cancel the system-image download, finish later.
No .exe installer was run at any point. Unpack (tar) only.

## Changed (installed and verified on disk)
- `C:\Users\TOSHIBA\Android\android-studio\` - Android Studio zip unpack. Verified:
  `C:\Users\TOSHIBA\Android\android-studio\bin\studio64.exe` exists.
  Zip: `android-studio-rabbit3-patch1-windows.zip` (2026.2.3.7) from
  `https://developer.android.com/studio` link
  `https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.7/android-studio-rabbit3-patch1-windows.zip`,
  1,532,817,371 bytes. Bundled JBR java: openjdk 25.0.4.1.
- `C:\Users\TOSHIBA\AppData\Local\Android\Sdk\cmdline-tools\latest\` - from
  `commandlinetools-win_latest.zip` (148,405,829 bytes,
  `https://dl.google.com/android/repository/commandlinetools-win_latest.zip`),
  unpacked with `--strip-components=1`. Verified `bin\sdkmanager.bat` exists.
  `sdkmanager --version` -> `1.1.17205650 (Android CLI)`; it warns sdkmanager is
  deprecated in favour of the `android` CLI.
- `C:\Users\TOSHIBA\AppData\Local\Android\Sdk\platform-tools\` 37.0.3 - verified `adb.exe` exists.
- `C:\Users\TOSHIBA\AppData\Local\Android\Sdk\emulator\` 37.3.10 - verified `emulator.exe` exists.
  Commands that worked:
  `sdkmanager.bat --sdk_root=C:\Users\TOSHIBA\AppData\Local\Android\Sdk "platform-tools" "emulator"`
  (downloads: platform-tools_r37.0.3-win.zip, emulator-windows_x64-16970787.zip).
- `C:\Users\TOSHIBA\AppData\Local\Android\Sdk\licenses\android-sdk-license` exists.
  `sdkmanager --licenses` output: `Warning: The --licenses option is no longer needed.`
- SDK top-level contents now: `.sdk, cmdline-tools, emulator, licenses, platform-tools`.

## Verified (exact commands + real output)
- `curl.exe -L -C - --retry 3` both zips: exit 0; sizes above.
- `tar -xf ... -C C:\Users\TOSHIBA\Android` -> studio64.exe True.
- `tar -xf commandlinetools... -C ...\Sdk\cmdline-tools\latest --strip-components=1` -> exit 0, sdkmanager.bat True.
- `sdkmanager --list --channel=0` (698 lines, saved in temp folder): newest *stable*
  Google APIs x86_64 image = `system-images/android-37.2/google_apis/x86_64` 8.0.0
  (android-38.x entries are beta, CANARY excluded). Matches project target SDK 37.
- `sdkmanager --list_installed`: cmdline-tools/latest, emulator 37.3.10, platform-tools 37.0.3.

## NOT installed / not done (cancelled at owner request)
- System image `system-images/android-37.2/google_apis/x86_64` (file
  `x86_64-37.2_r08.zip`, 2.3 GB): NOT installed. First try with the semicolon form
  `system-images;android-37.2;google_apis;x86_64` was split by the new tool into
  separate package names. Slash form then failed `Failed to download ...: closed`
  at 18% (436.4 MB / 2.3 GB), exit 1. One retry exited -1 with no output before the
  owner stopped the processes. `Sdk\system-images` does not exist.
- No AVD created (`C:\Users\TOSHIBA\.android\avd` does not exist; `.android` has only bin/cli/analytics.settings).
- `emulator -accel-check` NOT run. Boot test NOT run. `sys.boot_completed` NOT observed.

## Disk used so far
- Studio unpacked: 3.3 GB. SDK: 1.38 GB. Temp downloads folder: 1.57 GB.
  Total placed: about 6.25 GB. C: free 61.9 GB (was 67.8 GB at start).
- Leftover in `C:\Users\TOSHIBA\AppData\Local\Temp\opencode\android-dl\`:
  `android-studio-rabbit3-patch1-windows.zip` 1,532,817,371 bytes (1.46 GB),
  `commandlinetools-win_latest.zip` 148,405,829 bytes (142 MB) - both safe to delete later,
  plus sdkmanager-list.txt and install logs.

## Deviations
- System-image package string: new tool takes slash form
  `system-images/android-37.2/google_apis/x86_64`, not the semicolon form in T28/brief.
- Licence acceptance: `--licenses` is a no-op warning in this version; licence file exists anyway.
- Stopped mid-download per owner instruction (18:02), so steps 4-6 of the brief (AVD,
  accel-check, boot) were not attempted.

## Unproven
- Whether Windows Hypervisor Platform (WHPX) is switched on - still UNKNOWN; only
  `emulator -accel-check` (or an elevated feature check) can tell.
- Whether the emulator boots on this machine at all.
- Whether `avdmanager create avd` still works as documented under the new Android CLI shim.

## To resume later (exact commands)
```powershell
$env:ANDROID_SDK_ROOT='C:\Users\TOSHIBA\AppData\Local\Android\Sdk'
# 1. Install the ONE system image (slash form the new tool accepts; ~2.3 GB):
& $env:ANDROID_SDK_ROOT\cmdline-tools\latest\bin\sdkmanager.bat --sdk_root=$env:ANDROID_SDK_ROOT "system-images/android-37.2/google_apis/x86_64"
# 2. Create one AVD (Pixel profile, ~2048 MB RAM: set hw.ramSize=2048 in the AVD config.ini afterwards):
& $env:ANDROID_SDK_ROOT\cmdline-tools\latest\bin\avdmanager.bat create avd -n saurara -k "system-images;android-37.2;google_apis;x86_64" --device "pixel_6"
# 3. Acceleration check (quote full output; if WHPX missing, tick "Windows Hypervisor Platform"
#    in Turn Windows features on or off, then restart - needs admin, not done by agent):
& $env:ANDROID_SDK_ROOT\emulator\emulator.exe -accel-check
# 4. Headless boot check (allow up to 8 min), then stop it:
& $env:ANDROID_SDK_ROOT\emulator\emulator.exe -avd saurara -no-snapshot -no-boot-anim -no-window
& $env:ANDROID_SDK_ROOT\platform-tools\adb.exe wait-for-device
& $env:ANDROID_SDK_ROOT\platform-tools\adb.exe shell getprop sys.boot_completed   # expect 1
& $env:ANDROID_SDK_ROOT\platform-tools\adb.exe emu kill
# 5. Later launches:  & $env:ANDROID_SDK_ROOT\emulator\emulator.exe -avd saurara
```
java on PATH is 17.0.20.1; sdkmanager worked with it. Studio's bundled JBR is Java 25.

## Moved to D: (19 Dec 2026, T33)
- Android Studio, SDK and .android settings moved from C: to `D:\Android\android-studio`, `D:\Android\Sdk`, `D:\Android\.android`. Old C: paths are gone; the two downloaded zips in the temp android-dl folder were deleted (logs kept).
- User environment variables now: ANDROID_HOME=D:\Android\Sdk, ANDROID_SDK_ROOT=D:\Android\Sdk, ANDROID_USER_HOME=D:\Android\.android.
- For the resume commands above, replace the C: SDK path with D:\Android\Sdk (and .android settings live at D:\Android\.android). Full record: .agent/T33-report.md.
