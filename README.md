# Keeleklikk Helper

A userscript that lets you do [Keeleklikk](https://www.keeleklikk.ee/) lessons with the keyboard, and adds a small key pane at the bottom of the page so you never have to remember what does what.

> Unofficial. Not made by, or affiliated with, Keeleklikk or the people behind it. It only clicks buttons you could click yourself. It doesn't answer anything for you.

![Number badges on the pictures and the key pane at the bottom](docs/pictures.png)

## Why this exists

I'm learning Estonian with Keeleklikk. The course itself is good. The *clicking* is what wears me out.

A single lesson is dozens of small steps, and almost every one wants the mouse:

- Hit the tiny arrow to go to the next step. Then again. Then again.
- Listen to a sentence, pick a picture, listen again, hunt for the little replay button.
- Drag twenty words into the right box, one at a time, with a mouse.
- Click a flag next to each line of a dialogue to peek at the translation, then click it again to hide it so I actually practise.
- Watch a video, miss a phrase, drag the YouTube bar back by hand and overshoot.

None of this is hard. It's just slow and fiddly, and it turns "I'll do ten minutes before bed" into mouse-hand cramps and a lot of attention spent on *where to click* instead of on the language. I wanted to keep my eyes on the Estonian and my hands on the keyboard.

So I wrote this. Press a number to choose the answer with that number. Press a key to replay the audio. Jump back five seconds in a video. Send the highlighted word to a box. Move on to the next step. And when a hotkey isn't obvious, the pane at the bottom lists the keys that work *on the page you're looking at*, and it's clickable, so it works on a phone too.

## What it does

- **Hotkeys for each kind of step**, so you rarely need the mouse. Previous/next step works everywhere.
- **Number badges** on answers and pictures. Press the number to pick it (`Shift` + number for 11–20).
- **Replay audio** with `R`. Video and audio get ±5 s / ±10 s seek, speed up/down, and fullscreen.
- **Translations on demand**: toggle one line or all of them from the keyboard.
- **Word-sorting steps**: the next word is highlighted, one key sends it to a box, another skips it.
- **The "task complete" popup** is keyboard-friendly too: `Enter` for the highlighted button, `]` next, `R` retry, `Esc` close.
- **A key pane** docked at the bottom that shows only the keys relevant to the current step. Collapse or expand it with `?` or `H`. On phones it starts collapsed and the keys are tappable buttons.
- **Works with non-QWERTY layouts** (Colemak, Dvorak, …): letter hotkeys follow the character you type, not the physical key.
- While you're typing in a text box, the hotkeys stay out of your way (`Alt` + key still works).

![Dialogue with per-line translation toggles and the keys for it](docs/dialogue.png)

![Picking a word and sending it to a box with a key](docs/groups.png)

![The end-of-step popup and its keys](docs/done-popup.png)

## Install

1. Get a userscript manager for your browser, for example [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Open the script file: [`keeleklikk-helper.user.js`](https://github.com/iNViTiON/keeleklikk-helper/raw/main/keeleklikk-helper.user.js). Your manager should offer to install it. Confirm.
3. Open any lesson step on Keeleklikk. The "⌨ Keys" bar appears at the bottom.

That's all. It runs only on Keeleklikk lesson pages and doesn't send anything anywhere. Your only stored setting is whether the pane is collapsed.

### On a phone or tablet

The pane starts collapsed on touch screens; tap **⌨ Keys** to open it and tap the buttons. I built this mostly for the keyboard, so touch is the less-tested part. Bug reports welcome.

- **iPad / iPhone (Safari):** install the free [Userscripts](https://apps.apple.com/us/app/userscripts/id1463298887) app, turn it on under Settings → Apps → Safari → Extensions, then open the script link above in Safari and install it. A Bluetooth or Magic Keyboard gives you all the hotkeys. Other iOS browsers can't run userscripts.
- **Android:** Firefox with Violentmonkey or Tampermonkey.

The iPad route is untested so far. If a key or button does nothing there, please open an issue with the step number.

## Tips

- Not sure what a key does? Press `?` (or `H`) and look at the pane.
- Keys do nothing while the cursor is in a text field, so typing answers works as usual. Use `Alt` + key there (for example `Alt` + `Enter` to check).
- If a key misbehaves on some step, tell me the step and the key (see below).

## Known limits

- It was built by looking at how the site's pages behave today. If Keeleklikk changes its pages, some keys may stop working until the script is updated.
- Fullscreen falls back to a "fake" fullscreen if the browser refuses the real one.
- Phone and touch use is lightly tested.

## Contributing

Issues and pull requests are welcome. If something misbehaves, please include the step you were on (the number in the page title, like `6.2.16`), the key you pressed, and your browser plus userscript manager.

The whole thing is one file, [`keeleklikk-helper.user.js`](keeleklikk-helper.user.js), with no build step. Edit it, reload the page.

## Screenshots and trademarks

The screenshots above show pages from Keeleklikk and belong to their respective owners. They're included only to show how the helper looks. "Keeleklikk" is the name of the language-learning site this script works with.

## License

[MIT](LICENSE)
