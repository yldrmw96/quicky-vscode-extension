# VS Code Quicky

![VS Code](https://img.shields.io/badge/VSCode-Extension-blue?logo=visualstudiocode)
![License](https://img.shields.io/github/license/sourcebound/vscode-quicky)
![Issues](https://img.shields.io/github/issues/sourcebound/vscode-quicky)

---

`Quicky` is a lightweight Visual Studio Code extension that lets you toggle any setting you add to the menu from the editor title bar with a single click.
### Basic Usage

- Click the <img src="https://i.imgur.com/BSaaU9n.png" alt="VS Code Quicky Logo" width="20px" align="middle" height="20px" style="vertical-align: middle;" />
  icon in the top-right corner of the editor tab. Pick the setting you want to update from the list and select the value to apply from the options.

- Click the **Open configuration file** command in the Quicky menu to open the settings file.

<br />

You can define your own settings using the `quicky.settingDefinitions` key in `settings.json`.


### Example


<figure align="center" style="margin: 0 auto;">
  <img src="https://i.imgur.com/GQa8tYN.gif" alt="VS Code Quicky Demo" width="100%" />
</figure>
 <br />

in `settings.json`:

<br />

```json
"quicky.settingDefinitions": [
  {
    "id": "window.zoomLevel",
    "label": "Zoom level",
    "options": [
      { "value": 0.9, "label": "100%" },
      { "value": 1.0, "label": "125%" },
      { "value": 1.1, "label": "150%" },
      { "value": 1.2, "label": "175%" },
      { "value": 4, "label": "200%" }
    ],
    "defaultOptionValue": 0.9
  }
]
```

| Property             | Description                                                                                    |
| -------------------- | ---------------------------------------------------------------------------------------------- |
| `id`                 | The exact key of the setting that will be updated.                                             |
| `label`              | The title displayed in the menu (falls back to `id` if omitted).                               |
| `options`            | The options presented to users; the `value` can be a `string`, `number`, `boolean`, or `null`. |
| `defaultOptionValue` | The value to use when a setting definition has not been saved yet (optional).                  |

## Notes

> [!NOTE]
> You can add multiple definitions; the latest entry with the same `id` overrides the previous one.

---

## Contributing

Use [GitHub Issues](https://github.com/yildirim/vscode-quicky/issues) for bug reports, suggestions, and pull requests. If you would like to share a new definition example or improve the docs, please open an issue.

## Installation

Install the extension from VS Code Marketplace and open the settings file to add your own settings.

## License

This project is licensed under the [GNU Affero General Public License v3.0](https://github.com/sourcebound/vscode-quicky/blob/HEAD/LICENSE).
Remember to review the license terms before using the code in your own projects.
