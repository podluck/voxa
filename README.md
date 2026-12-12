# Voxa for macOS

Hold **Fn / Globe**, speak, and release to paste your words into the active app. This edition of Voxa runs exclusively on macOS and supports Apple Silicon and Intel Macs.

**[Mac setup guide](https://podluck.github.io/voxa/)** · **[Download for Apple Silicon](https://github.com/podluck/voxa/releases/latest/download/Voxa-macOS-arm64.zip)** · **[Download for Intel](https://github.com/podluck/voxa/releases/latest/download/Voxa-macOS-x64.zip)**

## Install and dictate

1. Open **Apple menu → About This Mac**. Choose the Apple Silicon ZIP for an Apple chip, or the Intel ZIP for an Intel processor. Voxa requires macOS 11 or later.
2. Unzip the download, move **Voxa.app** to **Applications**, and open it. These builds are ad-hoc signed. If macOS blocks launch, review the download source before using **Privacy & Security → Open Anyway**. [Apple’s instructions](https://support.apple.com/en-us/102445)
3. In **System Settings → Keyboard**, set **Press Fn (Globe) key to** to **Do Nothing**. Change any other dictation shortcut assigned to Fn. On older macOS versions, look in **System Preferences**.
4. In **Voxa → Settings → Desktop access**, allow **Microphone** for recording and **Accessibility** for paste. If the Fn listener needs access, enable Voxa in **Input Monitoring**. Reopen Voxa if macOS asks.
5. Under **Speech engine**, enter your own [Groq API key](https://console.groq.com/keys) or choose **Local Whisper**. The default local command uses an installed `whisper-cli` and the model `~/whisper/ggml-base.en.bin`. You can edit the command and model path in Settings. [whisper.cpp installation](https://github.com/ggml-org/whisper.cpp#quick-start)
6. Click in a TextEdit document, hold **Fn**, speak, and release. **REC** in the menu bar indicates recording. With hands-free enabled, double-tap Fn to record and tap once to finish.

Test Fn without recording in **Settings → Behaviour**. The key field should show **Fn pressed** while held. Use **Test paste in 3s** to check Accessibility separately. On keyboards that handle Fn entirely in firmware, use Voxa’s on-screen microphone. Closing the window keeps the app available. Choose **Quit** from the menu bar icon to exit.

## Features and data

Styles, custom vocabulary, spoken snippets, microphone selection and dictation history are available in the app. With Groq selected, AI clean-up can format dictation, and Command Mode can rewrite selected text.

Settings, the Groq key and history are saved in `~/.voxa`. Local Whisper writes the latest recording to `~/.voxa/rec.wav` and runs your configured command. Groq transcription sends audio to Groq. Groq clean-up and Command Mode also send the text being processed. The Fn listener handles key events locally.

## Develop and package

Use macOS, Node.js 22.12 or later and Xcode Command Line Tools (`xcode-select --install`).

```sh
npm ci
npm test
npm start
```

Starting Voxa compiles the native Fn listener. Development permissions may be listed under **Electron** in System Settings. To build a ZIP for this Mac, run `npm run dist`. Use `npm run dist:mac -- --arm64 --x64` for both architectures. The ZIP files are written to `dist/`.

You can edit [the fork online](https://github.dev/podluck/voxa). [GitHub Actions](https://github.com/podluck/voxa/actions/workflows/macos.yml) builds, tests and verifies the Mac archives. The public website is published from `main` → `docs/` with GitHub Pages. Its download buttons use the latest [GitHub Release](https://github.com/podluck/voxa/releases/latest). Include both `Voxa-macOS-arm64.zip` and `Voxa-macOS-x64.zip` when publishing a release.

This macOS edition is maintained in [podluck/voxa](https://github.com/podluck/voxa) and derives from [the original Voxa project](https://github.com/bennettc1213/voxa).
