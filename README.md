# Gmail duela egun

<img src="extension/icons/icon128.png" width="64" alt="Gmail duela egun icon: four fuchsia tally marks crossed by a white line">

Shows next to each email's date in Gmail how many days ago it was sent, in Basque, by BURU labs:
`(gaur)`, `(atzo)`, `(duela 148 egun)`.

The label is coloured by age:

| Days | Colour |
|------|--------|
| 0–2  | grey |
| 3–14 | amber |
| 15+  | fuchsia `#e11d48` |

- The label is drawn with a CSS pseudo-element, so it is never added to Gmail's page and
  cannot be duplicated however often Gmail redraws the message.
- If Gmail already shows its own relative date (“10 days ago”), the extension stays quiet so
  the information is not repeated.
- Work is done in idle time, only on the parts of the page Gmail has just changed.

## Install

### Developer mode

1. Download the zip from the [latest release](https://github.com/joxerg/gmail-duela-egun/releases/latest) and unzip it,
   or clone this repository.
2. Go to `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the unzipped folder (or the `extension/` folder of the clone).

## Privacy

The extension collects no data. See the [privacy policy](PRIVACY.md).

## License

[MIT](LICENSE) © BURU labs

Gmail is a trademark of Google LLC. This project is not affiliated with or endorsed by Google.
