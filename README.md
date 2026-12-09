# Car Info Card

<p align="center">
  <img src="https://raw.githubusercontent.com/davies1995/HA-Car-Card/main/icon.png" alt="Car Info Card icon" width="128" height="128">
</p>

A Home Assistant Lovelace card that shows a top-down plan of a vehicle, drawn as line art with doors, windows, the boot, and headlights highlighted in place. Windows turn red when they are down, and the boot is highlighted when it is open. The card also shows battery state of charge, mileage, and range, and can convert mileage and range between miles and kilometres.

<p align="center">
  <img src="https://raw.githubusercontent.com/davies1995/HA-Car-Card/main/docs/screenshot.png" alt="The card in a light theme with a fault code, open doors and windows, tyre pressures, and charging, and in a dark theme in German" width="570">
</p>

Choose the plan in the card settings. For a car not in the list, pick the generic shape closest to it.

| Plan | `car_model` | Charge port |
| --- | --- | --- |
| VW ID.3 | `vw-id3` | Right rear |
| BMW 3 Series | `bmw-3-series` | Front left |
| BMW i4 | `bmw-i4` | Right rear |
| BMW iX | `bmw-ix` | Right rear |
| Ford Mustang Mach-E | `ford-mustang-mach-e` | Front left |
| Hyundai Ioniq 5 | `hyundai-ioniq-5` | Right rear |
| Kia EV6 | `kia-ev6` | Right rear |
| MG4 | `mg4` | Left rear |
| Nissan Leaf | `nissan-leaf` | In the nose, shown at the front right |
| Polestar 2 | `polestar-2` | Left rear |
| Renault Megane E-Tech | `renault-megane-e-tech` | Front right |
| Renault Zoe | `renault-zoe` | In the nose, shown at the front right |
| Skoda Enyaq | `skoda-enyaq` | Right rear |
| smart forfour | `smart-forfour` | Right rear |
| Tesla Model 3 | `tesla-model-3` | Left rear |
| Tesla Model Y | `tesla-model-y` | Left rear |
| Volvo EX30 | `volvo-ex30` | Left rear |
| Volvo XC40 | `volvo-xc40` | Left rear |
| VW ID.4 | `vw-id4` | Right rear |
| Generic hatchback | `generic-hatchback` | Right rear |
| Generic saloon | `generic-saloon` | Right rear |
| Generic estate | `generic-estate` | Right rear |
| Generic SUV | `generic-suv` | Right rear |

Sunroof zones are drawn on the plans with an opening roof: VW ID.3, VW ID.4, Skoda Enyaq, BMW i4, and Volvo XC40.

## Features

- Configurable top-down plan, with the front at the top
- Doors, windows, the boot, and headlights highlighted on the line drawing
- Side windows highlighted red when down, whether the door is open or shut
- Boot highlighted when open
- Line colour and background colour for the car plan
- Headlights turn pale yellow when their entity is on
- Type 2 connector beside the charge port when the cable is connected: green while charging, red when it is not
- Padlock at the top centre: red and open when unlocked, green and closed when locked
- British number plate on the same line as the card title and padlock, at the right of that row
- Vehicle type: ICE shows fuel tank level, EV shows battery and charging, Hybrid shows both
- Battery or fuel percentage with a level bar
- Mileage and range, each with its own source unit, converted into the display unit you choose
- Error codes: a warning triangle at the top of the card, with the code and its description underneath
- Bonnet or frunk, sunroof, and charge flap
- Tyre pressures beside each wheel on the plan, red when below a minimum you set
- Charging details under the battery: power, time to full or finish time, and the charge limit marked on the bar
- Tap and hold actions on the padlock (such as hold to lock, with confirmation) and a climate button
- Home or away, and service and MOT reminders that turn amber when due soon and red when overdue, with the MOT date looked up from the registration if you like
- "Updated 5 minutes ago", in amber once the data is older than you allow; unavailable zones turn grey
- Lines follow your theme's text colour, so the plan shows on dark themes
- Your Home Assistant language (English, German, French, Dutch, Spanish) and number format
- UK rear, UK front, EU, or plain number plates, with the green flash UK plates can carry on an EV
- Parking brake symbol beside the padlock: shown while the brake is applied or the car is in P, faded when released
- Sizes itself in the sections dashboard
- Extra entities: any other sensors, such as outside temperature or 12V battery, in boxes under mileage and range
- Action buttons: flash lights, horn, start charging, remote start, or anything else, with tap and hold actions
- Warns when the car is unlocked or left open away from home
- Shows how long a door, window, or the boot has been open
- Your own warning levels for the battery and fuel bars, and tyre pressures in bar, psi, or kPa
- Stacked, side-by-side, or plan-free layouts, and a plate that moves under the title on narrow cards
- Charging animation, turned off for anyone who prefers reduced motion
- Colours you can change from your theme (see Theme colours)
- A preview switch in the editor that shows every zone open, for checking the highlights

Every entity is optional. The card shows whatever you configure and leaves out the rest. An entity that is unavailable, or that has been removed, shows as unavailable or not found rather than breaking the card.

## Installation

### HACS

1. Open HACS, then Frontend (also shown as Dashboard).
2. Open the menu and choose **Custom repositories**.
3. Add `https://github.com/davies1995/HA-Car-Card` and select category **Lovelace** (Dashboard).
4. Install **Car Info Card**.
5. Reload the browser.

HACS downloads `car-info-card.js` from the latest GitHub release. Publishing a release runs the included workflow, which builds that file and attaches it.

### Manual

1. Copy `dist/car-info-card.js` to `config/www/community/HA-Car-Card/car-info-card.js`.
2. In **Settings → Dashboards → Resources → Add resource**, use `/local/community/HA-Car-Card/car-info-card.js` as a JavaScript module.
3. Reload the browser.

### Looking up the MOT date (optional, UK only)

The card's settings can fill in the MOT date from the registration on the card, using the DVLA's Vehicle Enquiry Service. The lookup runs in Home Assistant, so the DVLA API key stays on your server and is never sent to the browser or saved in the dashboard. You need a DVLA API key: request one at [register-for-ves.driver-vehicle-licensing.api.gov.uk](https://register-for-ves.driver-vehicle-licensing.api.gov.uk), and the DVLA emails it to you.

**The easy way, with no files to edit:**

1. In HACS, search for **DVLA Vehicle Enquiry Service** and install it. If it is not listed, add `https://github.com/jampez77/DVLA-Vehicle-Enquiry-Service` under **Custom repositories** with the category **Integration**, then install it.
2. Restart Home Assistant.
3. Go to **Settings → Devices & services → Add integration**, choose **DVLA Vehicle Enquiry Service**, and enter your API key and the car's registration. If it asks for a calendar, choose **Create a new calendar**.

Then, in the card's settings, enter the registration under **Vehicle**, open **Service and MOT**, and press **Look up MOT date**. The card asks the DVLA for the MOT expiry date and sets it as the MOT date. It is a fixed date, so look it up again after the car's next MOT. A car under three years old has no MOT date yet.

The integration also adds a sensor for the car, `sensor.dvla_<registration>_motexpirydate`, that it keeps up to date. To have the card follow it instead of a fixed date, choose that sensor as the MOT entity. When the DVLA has no MOT date for a car, the sensor shows three years after its first registration.

**Or with a REST command,** if you would rather not install the integration:

1. Add the key to `secrets.yaml` in your Home Assistant config folder:

   ```yaml
   dvla_api_key: "your-key-here"
   ```

2. Add this to `configuration.yaml`, then restart Home Assistant:

   ```yaml
   rest_command:
     dvla_vehicle_enquiry:
       url: https://driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles
       method: post
       headers:
         x-api-key: !secret dvla_api_key
         accept: application/json
       content_type: application/json
       payload: '{"registrationNumber": "{{ registration }}"}'
   ```

The button uses the integration's `dvla.lookup` action when it is installed, and the `rest_command.dvla_vehicle_enquiry` command otherwise. To use a command with another name, set `mot_lookup_action` to it, such as `rest_command.my_dvla`.

## Usage

Add **Car Info Card** from the card picker. Choose ICE, EV, or Hybrid under Vehicle type. ICE shows the fuel tank and hides charging. EV shows the battery and charging. Hybrid shows both. Line colour and background colour are under Vehicle. The other sections are Warnings and error codes, Doors, Windows, Boot, bonnet, and sunroof, Headlights, Tyres, Charging, Lock, Climate, Fuel or Battery, Mileage and range, Location and reminders, and Last update. Both the editor and the card follow your Home Assistant language.

```yaml
type: custom:car-info-card
title: My Vehicle
car_registration: AB12 CDE
car_model: vw-id3
vehicle_type: ev
line_color: [20, 40, 80]
background_color: [255, 255, 255]
front_left_door_entity: binary_sensor.my_car_front_left_door
front_right_door_entity: binary_sensor.my_car_front_right_door
rear_left_door_entity: binary_sensor.my_car_rear_left_door
rear_right_door_entity: binary_sensor.my_car_rear_right_door
front_left_window_entity: binary_sensor.my_car_front_left_window
front_right_window_entity: binary_sensor.my_car_front_right_window
rear_left_window_entity: binary_sensor.my_car_rear_left_window
rear_right_window_entity: binary_sensor.my_car_rear_right_window
boot_entity: binary_sensor.my_car_boot
headlights_entity: binary_sensor.my_car_headlights
charge_cable_entity: binary_sensor.my_car_charge_cable
charging_entity: sensor.my_car_charging
lock_entity: sensor.my_car_lock
battery_entity: sensor.my_car_battery
mileage_entity: sensor.my_car_odometer
mileage_unit: mi
range_entity: sensor.my_car_range
range_unit: km
display_unit: mi
```

The newer options, all optional:

```yaml
error_entity: sensor.my_car_fault_code
error_description_entity: sensor.my_car_fault_description
bonnet_entity: binary_sensor.my_car_bonnet
sunroof_entity: cover.my_car_sunroof
charge_flap_entity: binary_sensor.my_car_charge_flap
charge_power_entity: sensor.my_car_charge_power
charge_time_entity: sensor.my_car_time_to_full
charge_limit_entity: number.my_car_charge_limit
tyre_front_left_entity: sensor.my_car_tyre_front_left
tyre_front_right_entity: sensor.my_car_tyre_front_right
tyre_rear_left_entity: sensor.my_car_tyre_rear_left
tyre_rear_right_entity: sensor.my_car_tyre_rear_right
tyre_unit: psi
tyre_pressure_min: 32
parking_brake_entity: binary_sensor.my_car_parking_brake
plate_green_flash: true
lock_entity: lock.my_car
lock_hold_action:
  action: toggle
  confirmation: true
climate_entity: climate.my_car
location_entity: device_tracker.my_car
service_entity: sensor.my_car_service_due
mot_date: "2027-03-14"
stale_hours: 6
plate_style: eu
plate_country: D
layout: auto
low_level: 20
medium_level: 40
extra_entities:
  - sensor.my_car_outside_temperature
  - entity: sensor.my_car_12v_battery
    name: 12V battery
    icon: mdi:car-battery
    decimals: 1
buttons:
  - button.my_car_flash_lights
  - entity: button.my_car_horn
    name: Horn
    tap_action:
      action: toggle
      confirmation: true
  - entity: switch.my_car_charging
    icon: mdi:ev-station
  - name: Trip planner
    icon: mdi:map
    tap_action:
      action: navigate
      navigation_path: /dashboard-car/trips
```

### Extra entities and buttons

`extra_entities` and `buttons` are lists. Each entry is an entity id, or an entity with options:

- `name`: the label. Otherwise the entity's friendly name.
- `icon`: an `mdi:` icon. Otherwise the entity's own icon.
- `tap_action` and `hold_action`: any Home Assistant action, with optional `confirmation`.
- `unit` and `decimals`: extra entities only. The unit and how many decimals to show.

A button's tap toggles or presses its entity by default: a button entity is pressed, a lock locks or unlocks, and a switch turns on or off. Holding opens its details. A button can also have no entity, only a `tap_action`, such as a link to another dashboard. In the editor, pick entities for either list; names, icons, and actions you add in YAML stay as long as their entity stays in the list.

### Theme colours

These CSS variables change the card's colours from your theme or card-mod. Each falls back to Home Assistant's own colour when not set.

| Variable | Used for |
| --- | --- |
| `--car-info-door-color` | Open doors |
| `--car-info-window-color` | Open windows and sunroof |
| `--car-info-boot-color` | Open boot and bonnet |
| `--car-info-light-color` | Headlights when on |
| `--car-info-alert-color` | Alert text and low tyres |
| `--car-info-locked-color` | The padlock when locked |
| `--car-info-unlocked-color` | The padlock when unlocked, and its away warning |
| `--car-info-charging-color` | The connector and battery bar while charging |
| `--car-info-plate-color` | The UK rear plate |

### Error codes

`error_entity` can be a sensor whose state is the fault code, such as `P0420`, or a binary sensor that is `on` when there is a fault. While it reports a fault, a warning triangle shows at the top of the card with the code underneath. The description goes under the code. It comes from `error_description_entity` if you set one, or else from the error entity's `description`, `error_description`, `message`, or `text` attribute. A binary sensor's code is read from its `code`, `error_code`, `fault_code`, or `dtc` attribute. Without a code, the card shows "Fault reported". Nothing shows while the entity reports `ok`, `none`, `no error`, `0`, `off`, or is unavailable. Tap the warning to open the entity.

Left and right are the vehicle's own left and right. On a right-hand-drive car, the front left door is the passenger side.

A door, window, or the boot counts as open when the entity is `on`, `open`, `down`, or any number above 0. `off`, `closed`, `up`, and `0` stay closed. Windows are highlighted red whether the door is open or shut.

The charge connector is shown for an EV or hybrid while the cable entity is connected. It is green when the charging sensor reports `charging`, and red when that sensor reports `not charging`. An ICE vehicle hides charging and shows fuel level instead of battery state of charge. The padlock is red and open when the car is unlocked, and green and closed when it is locked. Matching ignores case, so `Locked` and `UNLOCKED` both work. A binary sensor that is `on` counts as locked. A lock entity, or a binary sensor with the lock device class, follows Home Assistant: `on` is unlocked and `off` is locked.

`mileage_unit` and `range_unit` are the units those entities report. `display_unit` is what the card shows. If they differ, the card converts the value. One mile is treated as 1.609344 kilometres.

## Options

| Option | Description |
| --- | --- |
| `title` | Card title. Defaults to `My Vehicle`, in your language. |
| `car_registration` | Registration shown on a number plate, on the same line as the title and padlock. |
| `plate_style` | `uk` (yellow rear, the default), `uk-front` (white), `eu` (white with a blue band), or `plain`. |
| `plate_country` | Letters in the EU plate's blue band, such as `D`. Defaults to `EU`. |
| `plate_green_flash` | EV only, on `uk` and `uk-front` plates. Shows the green band of a UK zero-emission plate instead of the blue one. |
| `vehicle_type` | `ice`, `ev`, or `hybrid`. Defaults to `ev`. |
| `car_model` | Plan to draw: one of the ids in the table at the top, such as `vw-id3`, `tesla-model-y`, or `generic-suv`. Defaults to `vw-id3`. |
| `front_left_door_entity` | Front left door. Also `front_right`, `rear_left`, and `rear_right`. |
| `front_left_window_entity` | Front left window. Also the other three side windows. |
| `boot_entity` | Boot or tailgate. |
| `bonnet_entity` | Bonnet or frunk. Highlighted on the plan when open. |
| `sunroof_entity` | Sunroof. Red when open or its position is above 0. The Model 3 plan has no sunroof zone, so there it only appears in the alerts. |
| `error_entity` | Fault code sensor, or a binary sensor that is on with a fault. See Error codes. |
| `error_description_entity` | Description shown under the code. |
| `headlights_entity` | Turns both headlights pale yellow when on. |
| `line_color` | Colour of the car outline, as `[red, green, blue]` from 0 to 255, or a `#rrggbb` colour. When empty, black or white to suit `background_color`, or your theme's text colour with no background. |
| `background_color` | Fill behind the car, in the same form as `line_color`. Empty, `transparent`, or `none` leaves the card background showing. |
| `background_transparent` | No fill behind the car, even when a background colour or the older white background is set. |
| `white_background` | Older switch for a white plan fill. Still used when no background colour is set and the background is not transparent. |
| `charge_cable_entity` | EV and hybrid only. Shows a Type 2 connector beside the charge port when connected, on, or plugged in. |
| `charging_entity` | EV and hybrid only. Sensor reporting `charging` or `not charging`. The connector is green while charging and red when it is not. |
| `charge_flap_entity` | EV and hybrid only. An amber connector marks the flap when it is open with no cable connected. |
| `charge_power_entity` | EV and hybrid only. Charging power, shown under the battery while charging. |
| `charge_time_entity` | EV and hybrid only. Minutes, hours, or `h:mm` remaining, or a timestamp for when charging finishes. |
| `charge_limit_entity` | EV and hybrid only. Target charge, marked on the battery bar. |
| `fuel_entity` | ICE and hybrid only. Fuel tank level as a percentage. |
| `lock_entity` | Lock, binary sensor, or sensor. `locked` and `unlocked` match in any case. Red open padlock when unlocked, green closed padlock when locked. |
| `lock_tap_action` | What tapping the padlock does. Opens the entity by default. Any Home Assistant action, with optional `confirmation`. |
| `lock_hold_action` | What holding the padlock does. `toggle` locks or unlocks a lock entity. |
| `parking_brake_entity` | Parking brake, shown as the brake symbol beside the padlock. Applied for `on`, `engaged`, `applied`, or `P`/`park` from a gear sensor. Faded for `off`, `released`, or `D`, `R`, `N`. Matching ignores case. |
| `tyre_front_left_entity` | Tyre pressure, shown beside the wheel. Also `tyre_front_right_entity`, `tyre_rear_left_entity`, and `tyre_rear_right_entity`. |
| `tyre_unit` | `bar`, `psi`, or `kpa`. Converts tyre pressures into that unit. Without it, pressures show as their entities report them. |
| `tyre_pressure_min` | Tyres below this, in the unit shown on the card, turn red. |
| `climate_entity` | Climate, switch, input boolean, button, or script for heating or cooling the car. Shown as a button under the plan. |
| `cabin_temperature_entity` | Cabin temperature for the climate button. Otherwise the climate entity's current temperature. |
| `climate_tap_action` | Defaults to `toggle`, which turns climate on or off, or presses a button. |
| `climate_hold_action` | Defaults to `more-info`. |
| `location_entity` | Device tracker or person. Shows Home, the zone, or Away. |
| `service_entity` | Date, days, or distance until the next service, or a binary sensor that is on when due. Amber within 30 days or 1,000 distance units, red when overdue. |
| `mot_entity` | The MOT expiry date or days left, shown the same way. |
| `service_date` | The date the next service is due, as `YYYY-MM-DD`, instead of an entity. The editor has a date picker for it. |
| `mot_date` | The MOT due date, as `YYYY-MM-DD`, instead of an entity. The card settings can look it up from the registration: see [Looking up the MOT date](#looking-up-the-mot-date-optional-uk-only). |
| `mot_lookup_action` | The Home Assistant action the MOT lookup calls. By default `dvla.lookup` when the DVLA integration is installed, otherwise `rest_command.dvla_vehicle_enquiry`. |
| `service_source` | `entity` or `date`: which of the two to use. Only needed when both are set; otherwise the card uses whichever is filled in. Also `mot_source`. |
| `battery_entity` | EV and hybrid only. Battery state of charge, usually a percentage. |
| `mileage_entity` | Odometer. |
| `mileage_unit` | `mi` or `km`, the unit that entity reports. |
| `range_entity` | Remaining range. |
| `range_unit` | `mi` or `km`, the unit that entity reports. |
| `display_unit` | `mi` or `km`, the unit shown on the card. |
| `show_last_updated` | Shows when the car last reported. Defaults to `true`. |
| `last_updated_entity` | A timestamp of the car's last report, or any entity that changes when it reports. Otherwise the newest change among the card's entities. |
| `stale_hours` | Hours before the last update turns amber. Defaults to `12`. |
| `extra_entities` | More sensors to show in boxes under mileage and range. See Extra entities and buttons. |
| `buttons` | A row of action buttons under the plan. See Extra entities and buttons. |
| `away_warning` | With a location entity, warns when the car is unlocked, or a door, window, or the boot is open, while it is away from home. Defaults to `true`. |
| `show_open_duration` | Adds how long something has been open to the alerts, such as "Boot open (25 min)". Defaults to `true`. |
| `low_level` | The battery and fuel bars turn red at or below this percentage. Defaults to `15`. |
| `medium_level` | The bars turn amber at or below this percentage. Defaults to `30`. |
| `layout` | `stacked` (the default), `auto` for the plan beside the details when the card is about 630 pixels wide or more, or `no_plan` to hide the drawing and keep the alerts. |
| `charging_animation` | Stripes on the battery bar and a pulsing connector while charging. Defaults to `true`. Always off when the device asks for reduced motion. |
| `preview_open` | Shows every zone open, to check the highlights while setting up. A banner says so on the card. Turn it off when done. |

## Development

Requires Node.js 18 or newer.

```bash
npm install
npm test
npm run build
```

The bundle is written to `dist/car-info-card.js`, and that file is committed. The CI workflow runs the tests on every push and pull request, and fails if the committed bundle does not match a fresh build. The version shown in the browser console comes from `package.json`.

### Adding a vehicle

Each vehicle is a data module in `src/vehicles/`, such as `vw-id3.js`. It gives the drawing, its size and `viewBox`, the charge port position, and the polygons for the four doors, four windows, two headlights, and the boot, in the drawing's own pixel coordinates. `src/vehicles/plan.js` draws every vehicle from that data.

`scripts/plans.py` makes and maintains vehicles. It needs Python 3.10 or newer and the packages in `scripts/requirements.txt`:

```bash
pip install -r scripts/requirements.txt
```

1. Make a top-down drawing with the front at the top: black lines on a transparent background, about 800 pixels tall, as SVG or PNG. Then start the vehicle:

   ```bash
   python3 scripts/plans.py new my-car --label "My Car" --art my-car.svg
   ```

   This stores the drawing in `src/vehicles/my-car-plan.js`, writes the data module `src/vehicles/my-car.js`, adds it to `VEHICLES` in `src/vehicles/index.js`, and starts a spec at `scripts/zones/my-car.json`. It also writes `my-car-regions.png`, which marks every enclosed shape in the drawing with a point inside it.

2. Fill in the spec with points from that image: one inside each left-hand side window, the boot lid, and the left headlight; the top and bottom rows of the front and rear doors; and the point the charge connector sits beside. The right-hand side is mirrored from the left unless you give it too. `python3 scripts/plans.py --help` describes every field, and `scripts/zones/` has a spec for each vehicle.

3. Check the zones over the drawing, labelled and in the card's colours, then write them into the data module:

   ```bash
   python3 scripts/plans.py zones scripts/zones/my-car.json --preview zones.png
   python3 scripts/plans.py zones scripts/zones/my-car.json --write
   ```

   The tool warns about likely mistakes, such as a point that picked the body instead of a window, or left and right shapes of very different sizes.

4. Run `npm test`, then `npm run build`.

After changing a drawing, store it again with `python3 scripts/plans.py render art/my-car.svg src/vehicles/my-car-plan.js` (or `encode` for a PNG), then run `zones --write` again. `python3 scripts/plans.py check` fails if any vehicle's zones differ from its spec, and CI runs it on every push. The SVG drawings are in `art/`. Every plan except the ID.3, Model 3, 3 Series, and forfour is drawn by `scripts/lineart/draw.py` from the proportions in `scripts/lineart/cars.py`, which also writes its zone spec; to adjust one, change its entry, run `python3 scripts/lineart/draw.py <id>`, then `render` and `zones --write` as above.

## Releasing

Publish a GitHub release. The **Release Custom Card** workflow builds the card and attaches `dist/car-info-card.js`.
