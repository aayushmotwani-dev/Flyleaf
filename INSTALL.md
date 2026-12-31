# Install Flyleaf as an app

Flyleaf runs in the browser at https://flyleaf-aayush.vercel.app. The same app can also be installed on Windows, Mac and iPhone. It then works offline, opens book files from the file manager, and turns pages with a curl.

An installed app has its own library. To move your work, use "Save a backup" in one and "Restore" in the other.

## Get the files

GitHub builds all of them, so you do not need a Mac.

1. Open [Actions, Build apps](https://github.com/aayushmotwani-dev/Flyleaf/actions/workflows/apps.yml). In a copy of this repository, press "Run workflow" first. It takes about 15 minutes.
2. Open the newest finished run. The files are at the bottom under Artifacts: `Flyleaf-Windows`, `Flyleaf-Mac` and `Flyleaf-iPhone`. GitHub only shows the download to people who are signed in, and deletes the files after 90 days.

## Windows

Unzip the download and run `Flyleaf-Setup-1.0.0.exe`. Windows shows "Windows protected your PC", because the installer is not signed. A certificate costs money every year. Click "More info", then "Run anyway".

## Mac

Use the `arm64` file for a Mac with an Apple chip and the `x64` file for one with an Intel chip. Open it and drag Flyleaf into Applications.

The app is not signed by Apple, so the first start is blocked. Open System Settings, "Privacy & Security", scroll down and click "Open Anyway".

## iPhone

Apple only allows apps outside the App Store if they are signed with your own Apple ID. A free one is enough, but the app then runs for 7 days and has to be installed again. Your library stays when you install over it.

1. On a Windows PC or a Mac, install [Sideloadly](https://sideloadly.io).
2. Connect the iPhone with a cable and tap "Trust".
3. Drag `Flyleaf.ipa` into Sideloadly, enter your Apple ID and press "Start".
4. On the iPhone, open Settings, General, "VPN & Device Management", tap your Apple ID and "Trust". If iOS asks for it, turn on Developer Mode under "Privacy & Security" and restart.

Without a computer: open the website in Safari, tap Share, then "Add to Home Screen".

## Build it yourself

```bash
npm install
npm install --prefix native
cd native
npm run web          # builds the app into native/www
npm run desktop      # starts it in a window
npm run dist:win     # on Windows: native/dist/Flyleaf-Setup-1.0.0.exe
npm run dist:mac     # on a Mac: one .dmg for each chip
npm run sync:ios     # on a Mac: then open native/ios/App/App.xcodeproj in Xcode
```

Windows and Mac use Electron, the iPhone uses Capacitor. Both show the same files as the website.

## How the apps are tested

The workflow installs each app on a fresh machine and uses it: it creates a book, types a sentence, reads it as an e-book, opens an EPUB from outside, turns pages, closes the app, starts it again and checks that everything is still there. `native/test` has the scripts, and every run keeps the pictures it took.

| App | Tested on |
| --- | --- |
| Windows | Windows Server, with the installer |
| Mac | macOS 26 on an Apple chip and on an Intel chip. The Intel machine at GitHub has no 3D graphics, so the typewriter was not shown there |
| iPhone | Simulator of an iPhone 17 Pro. Not yet on a real iPhone, because signing needs your Apple ID |
