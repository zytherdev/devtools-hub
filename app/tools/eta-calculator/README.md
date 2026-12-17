# ETA Calculator

**Status:** Implemented

Estimate a journey's arrival time from route distance, average speed, a local departure date and time, and planned stops. A separate **Task progress ETA** section preserves the original workflow: estimate completion from the elapsed time for reported progress or from a known throughput. Both calculations run locally in the browser. Journey departure and task reference times are interpreted in the device's local time zone; results are shown in that same local zone.

## Inputs

- `distance`: positive route distance; `distanceUnit` supports `km`, `mi`, or `nm`.
- `speed`: positive average speed; `speedUnit` supports `km/h`, `mph`, or `knots`.
- `departureAt`: UTC ISO timestamp in `YYYY-MM-DDTHH:mm:ss.sssZ` format for the calculation engine.
- `stopCount`: whole number from 0 to 100.
- `stopMinutes`: minutes for each planned stop, from 0 to 1,440.

Driving time is calculated from distance divided by speed after unit conversion. Break time (`stopCount × stopMinutes`) is added to driving time, then the total is added to the departure instant. One nautical mile is 1.852 km and one knot is one nautical mile per hour. The calculator assumes a constant average speed and does not account for traffic, weather, or unplanned delays.

For task estimates, `progress` is a percentage from 0 to 100. Provide exactly one of `elapsedMinutes` or `throughputPercentPerHour`, plus a UTC `asOf` timestamp. The elapsed-time method infers a constant progress rate from the time spent reaching the reported percentage; the throughput method uses percentage points completed per hour. These are simple projections and do not account for changes in work rate.

The engine rejects unsupported units, invalid or missing fields, invalid UTC dates, estimates longer than 100 years, and non-empty options. Journey results include separate driving and stop duration, total journey time, and UTC departure and arrival timestamps. Task results include progress, estimation method, remaining time, reference instant, and projected completion.

## Files

- [definition.ts](definition.ts): metadata and an example journey.
- [logic.ts](logic.ts): unit conversion, validation, journey ETA, and task-progress ETA calculations.
- [Tool.tsx](Tool.tsx): accessible journey form and separate task-progress form.
- Focused tests: [tests/tools/eta-calculator.test.cjs](../../../tests/tools/eta-calculator.test.cjs).
