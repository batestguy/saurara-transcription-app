# T28 — Android emulator without installing Android Studio

## Changed
- `.agent/T28-report.md:1` — this report; `.agent/T28-progress.md:1` — progress. Nothing downloaded/installed.

## Verified
1. **Zip exists.** FACT https://developer.android.com/studio (2026-12-19): main page lists Windows `android-studio-rabbit3-patch1-windows.zip` (1.5 GB, "No .exe installer") alongside the `.exe`; install steps: unpack, copy `android-studio` to Program Files, run `bin\studio64.exe` — https://developer.android.com/studio/install.md.txt
2. **Tools-only zip.** FACT same downloads page: "Command line tools only" → Windows `commandlinetools-win_latest.zip`; "you can download the basic Android command-line tools… use the included `sdkmanager` to download other SDK packages." Layout: `<sdk>\cmdline-tools\latest\` with `lib`,`bin` — https://developer.android.com/studio/command-line/sdkmanager.md.txt
3. **Packages / AVD (no IDE).** FACT: `sdkmanager "platform-tools" "platforms;android-36"`; `avdmanager create avd -n test -k "system-images;android-25;google_apis;x86"` (pattern `system-images;android-<API>;<variant>;<arch>`); start `emulator -avd <name>`; `sdkmanager --licenses` without Studio — sdkmanager/avdmanager/emulator pages above and https://developer.android.com/tools/avdmanager.md.txt , https://developer.android.com/studio/run/emulator-commandline.md.txt
4. **Emulator-only zip.** FACT https://developer.android.com/studio/emulator_archive.md.txt : "Unzip the emulator zip file… Move the contents into the SDK installation directory" (Windows `%LocalAppData%\Android\Sdk`); licence = NOTICE in package. File table was an iframe — names/sizes unread.
5. **Shortest path (INFERENCE from 1–3).** Tools zip → `cmdline-tools\latest` → accept licences → install `emulator`*, `platform-tools`, one `system-images;…;x86_64` → `avdmanager create avd` → `emulator -avd`. IDE not needed for emulator; project note "Android Studio 2026.1.4+" (AGENTS.md:54) is a Phase-3 Capacitor requirement, not an emulator requirement. Disk: official minimum "Studio & Emulator: 16GB of free space", "up to 6GB… for each additional AVD" — install page above. *`emulator` package string not quoted verbatim in fetched text.
6. **Windows.** FACT install page: minimum OS "64-bit Microsoft Windows 10", no build number given. WHPX page requires "Windows 10 version 1803 or higher" — https://developer.android.com/studio/run/emulator-acceleration.md.txt . INFERENCE: build 22000 (Win11 21H2) is not excluded, but no source fetched maps builds to versions.
7. **Hypervisor.** FACT acceleration page: WHPX "might not be turned on by default"; enable via "Turn Windows features on or off" → tick "Windows Hypervisor Platform" → restart; verify with `emulator -accel-check` ("WHPX… is installed and usable"). AEHD driver alternative needs Hyper-V features disabled and is sunset 31 Dec 2026; "If you need these features, use WHPX instead" — so WHPX is presented as its own checkbox, usable alongside Hyper-V hypervisor used by WSL2.
8. **Licence.** FACT downloads/install pages: must agree before downloading; SDK licence covers SDK "specifically including the Android system files, packaged APIs, and Google APIs add-ons" (§1.1); per-package acceptance via `sdkmanager --licenses`.

## Deviations
- Pages now mark `sdkmanager`, `avdmanager`, `emulator` "deprecated" for a new Android CLI — classic commands above are what fetched pages document; CLI not fetched (budget).
- Used 8/8 requests to developer.android.com only; one fetch failed (managing-avds-commandline).

## Unproven
- Whether WHPX is already enabled on this machine (needs elevated check / `emulator -accel-check` after install — secretary's probe could not check it).
- Exact sizes of tools zip, emulator zip, and any system image; emulator-only file names; `"emulator"` package string verbatim.
- Any system-image-specific licence beyond SDK licence + emulator NOTICE.
- Whether build 22000 passes an unstated build threshold; whether classic commands still work in current CLI era.
