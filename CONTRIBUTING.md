# Working on OldenForge

The application code is MIT-licensed. Third-party game material and SDK binaries have separate notices; read `THIRD-PARTY-NOTICES.md` before reusing them.

Windows requirements: .NET Framework 4.7.2+, WebView2 Runtime, and Node.js for tests. The pinned WebView2 SDK assemblies are included with their original notices, so a native build does not need an internet restore.

Run `./build.ps1` in PowerShell to build `OldenForge.exe`. The script uses the .NET Framework C# compiler already installed on Windows. Run `./test.ps1` for the calculation and interface test suite. On other platforms, `node --test source/*.test.cjs` runs the JavaScript tests and `app/index.html` opens the web interface.

`app/engine.js` contains core calculations and scenario validation. `app/effects.js` assembles equipment, skills, talents, subclasses, laws, creature effects, and unit attacks. `app/hero-strike.js` owns the separately tested Heroic Strike rules. `app/app.js` handles the interface. `app/release.css` contains the 1.6 interface changes. `source/OldenForge.cs` is the Windows host, including scenario import/export and data-package validation.

When changing a game formula, record its patch/build and a reproducible example. Add tests for independent expected values, conditional effects, and saved-scenario compatibility. Do not silently use values from a different game patch. Unsupported mechanics must remain visible as limitations in the calculator.

Share changes as source files or a patch, accompanied by the relevant tests and a short description of the resulting behavior. A hosted public repository is not configured in this distribution. Both the portable application and the source archive can be shared directly.

Optional Windows + Edge interaction checks: `node source/browser-smoke.cjs`. This runs isolated headless browser profiles, checks focus/scroll/node continuity, outside-click dismissal, tooltips, equipment removal, full hero names and spell calculations at two window sizes. It writes reports and screenshots to a new temporary directory and never uses your normal WebView profile.

Layout regression check for 1.7.1: `node source/browser-smoke.cjs --layout-details`. It measures all eight stat axes, verifies title/icon separation at three wheel sizes, and tests nonmodal set previews at four window sizes.

Planner interaction checks: `node source/browser-smoke.cjs --planner` tests 1250×1150 and two smaller windows, skill/perk right-click actions, next-level choices, damage separation and the skill-picker layout. Rules and limitations are in `source/PLANNER.md`.
