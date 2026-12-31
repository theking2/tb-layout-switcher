# Deploying Auto Layout Switcher on workstations

This guide covers installing the add-on on a single workstation by hand, and
rolling it out to many workstations with Thunderbird enterprise policies.

- Add-on ID: `auto-layout-switcher@go321.eu`
- Requires: Thunderbird 128 or later
- Package: `auto-layout-switcher-<version>.xpi` from the
  [GitHub releases](https://github.com/theking2/tb-layout-switcher/releases),
  or built locally with `./build.sh`

## 1. Single workstation (manual install)

1. Download the `.xpi` from the
   [latest release](https://github.com/theking2/tb-layout-switcher/releases/latest).
2. In Thunderbird, open **Tools → Add-ons and Themes**.
3. Click the gear icon → **Install Add-on From File…** and select the `.xpi`.
4. Confirm the install prompt.

Once the add-on is listed on [addons.thunderbird.net](https://addons.thunderbird.net),
you can also search for "Auto Layout Switcher" in the Add-ons Manager and install
it from there. ATN installs update automatically.

To check it works, resize the main window across the breakpoint (default
1400px). The layout should switch within a few seconds, or immediately when the
window regains focus.

## 2. Many workstations (enterprise policies)

Thunderbird reads the same kind of enterprise policies as Firefox. Use the
`ExtensionSettings` policy to install the add-on for every user on a machine.

### Host the package

Every workstation must be able to read the `.xpi`. Use one of:

- the GitHub release asset, for example
  `https://github.com/theking2/tb-layout-switcher/releases/download/v0.2.0/auto-layout-switcher-0.2.0.xpi`
- an internal web server or file share, for example
  `file:///opt/thunderbird-addons/auto-layout-switcher-0.2.0.xpi` or
  `file://///fileserver/share/auto-layout-switcher-0.2.0.xpi`
- the ATN listing URL, once the add-on is published there

### Policy content

```json
{
  "policies": {
    "ExtensionSettings": {
      "auto-layout-switcher@go321.eu": {
        "installation_mode": "normal_installed",
        "install_url": "https://github.com/theking2/tb-layout-switcher/releases/download/v0.2.0/auto-layout-switcher-0.2.0.xpi"
      }
    }
  }
}
```

`installation_mode` options:

| Mode | Effect |
| --- | --- |
| `normal_installed` | Installed automatically; users can disable it. |
| `force_installed` | Installed automatically; users cannot disable or remove it. |
| `blocked` | Prevents installation. |

If the machine already has a `policies.json`, merge the `ExtensionSettings`
entry into it rather than replacing the file.

### Where to put it

| Platform | Method |
| --- | --- |
| Windows | `policies.json` in a `distribution` folder next to `thunderbird.exe` (for example `C:\Program Files\Mozilla Thunderbird\distribution\policies.json`), or Group Policy using the [Thunderbird ADMX templates](https://thunderbird.github.io/policy-templates/) |
| macOS | `Thunderbird.app/Contents/Resources/distribution/policies.json`, or a configuration profile (MDM) |
| Linux | `distribution/policies.json` inside the Thunderbird install directory (for example `/usr/lib/thunderbird/distribution/policies.json`; the path depends on the package) |

Note: updating Thunderbird can replace the install directory on some
platforms. Make sure your deployment tool puts `policies.json` back after an
upgrade, or use Group Policy / MDM where available.

Check the [Thunderbird policy templates](https://thunderbird.github.io/policy-templates/)
for the exact options supported by your Thunderbird version.

### Verify

1. Restart Thunderbird on a workstation.
2. Open **Help → Troubleshooting Information** and check the
   *Enterprise Policies* entry. It should say the policies are active; follow
   its link (`about:policies`) to see the loaded policies and any errors.
3. Open **Tools → Add-ons and Themes** and check that Auto Layout Switcher is
   listed.

## 3. Updates

From version 0.2.1 on, Thunderbird updates the add-on automatically, with no
user interaction:

- **Installed from ATN:** ATN handles the updates.
- **Installed from a GitHub `.xpi` (manual or policy):** the add-on's manifest
  sets an `update_url` pointing to
  [`updates.json`](https://raw.githubusercontent.com/theking2/tb-layout-switcher/main/updates.json)
  in this repository. Thunderbird checks it in the background (about once a
  day), downloads the new `.xpi`, checks its SHA-256 hash, and installs it.
  A new version that asks for extra permissions still shows a prompt.

Version 0.2.0 and earlier have no `update_url`, so those installs must be
updated to 0.2.1 once by hand (or by changing the policy's `install_url`).
After that, updates arrive on their own.

To check for an update straight away: **Tools → Add-ons and Themes** → gear
icon → **Check for Updates**.

Automatic updates follow Thunderbird's own setting. If users or a policy have
turned off add-on updates (gear icon → **Update Add-ons Automatically**), the
check still runs but the update waits for the user to install it.

### Pinning a version on managed workstations

`install_url` in the policy is only used for the first install. Once installed,
the add-on follows `updates.json`. To stay on a fixed version, host your own
copy of `updates.json` and the `.xpi`, or turn off add-on updates via policy.

## 4. Settings

Each user's settings (breakpoint and layouts) are stored in their Thunderbird
profile and set via **Tools → Auto Layout Switcher: Settings…**. The defaults
(1400px, `wide` below, `vertical` at or above) apply until a user changes them.

Admins cannot preset these values via policy yet. If you need that, please
[open an issue](https://github.com/theking2/tb-layout-switcher/issues).

## 5. Removal

- **Manual:** **Tools → Add-ons and Themes** → Auto Layout Switcher →
  **Remove**.
- **Policy:** set `installation_mode` to `blocked` for the add-on ID, or remove
  the entry. With `blocked`, Thunderbird uninstalls the add-on on next start.

## Troubleshooting

- **The add-on doesn't install from the policy:** check that the workstation can
  open `install_url` (proxy, firewall, file permissions), and that
  `about:policies` shows no errors. JSON syntax errors stop the whole file from
  loading.
- **The layout doesn't switch:** the add-on may be turned off. Check that
  **Tools → Auto Layout Switcher** shows "On".
- **Debug output:** open **Tools → Developer Tools → Error Console**. The
  add-on logs lines starting with `[auto-layout-switcher]` each time it changes
  the layout.
