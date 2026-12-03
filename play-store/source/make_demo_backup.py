"""Write the demo garage used for store screenshots and the feature graphic.

The records read like one person's real year with two cars, in US units, relative to the day the
script runs, so the reminders show one overdue, one due soon and the rest fine.

Usage: python3 make_demo_backup.py [--today 2026-12-03] [--out demo-backup.json]
"""
import argparse, json, random
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ap = argparse.ArgumentParser()
ap.add_argument("--today", default=date.today().isoformat())
ap.add_argument("--out", default=str(Path(__file__).with_name("demo-backup.json")))
args = ap.parse_args()
today = date.fromisoformat(args.today)
rng = random.Random(42)
iso = lambda d: d.isoformat()


def vehicle(vid, name, make=None, model=None, year=None, fuel="gasoline"):
    v = {"id": vid, "name": name, "fuelType": fuel, "distanceUnit": "mi", "volumeUnit": "galUS", "economyUnit": "mpgUS", "currency": "USD",
         "archived": False, "createdAtIso": iso(today - timedelta(days=420))}
    if make:
        v["make"] = make
    if model:
        v["model"] = model
    if year:
        v["year"] = year
    return v


vehicles = [vehicle("demo-daily", "Daily Driver", year=2019), vehicle("demo-wagon", "Family Wagon", year=2016)]
fuel, services, expenses, reminders = [], [], [], []

# Fill-ups every 9 to 14 days for 14 months, about 31 mpg in summer and 27 in winter.
for vid, start_odo, base_mpg, tank in [("demo-daily", 41200, 31.0, 11.5), ("demo-wagon", 88600, 24.0, 15.0)]:
    d = today - timedelta(days=425)
    odo = start_odo
    n = 0
    while d <= today - timedelta(days=2):
        winter = d.month in (12, 1, 2)
        mpg = base_mpg * (0.9 if winter else 1.0) * rng.uniform(0.98, 1.02)
        gallons = round(tank * rng.uniform(0.72, 0.9), 2)
        if n > 0:
            odo += round(gallons * mpg)
        price = round(rng.uniform(3.05, 3.69), 3)
        fuel.append({"id": f"{vid}-f{n}", "vehicleId": vid, "dateIso": iso(d), "odometer": odo, "volume": gallons,
                     "totalCost": round(gallons * price, 2), "unitPrice": price, "isFull": True, "missedBefore": False})
        n += 1
        d += timedelta(days=rng.randint(9, 14) if vid == "demo-daily" else rng.randint(12, 18))


def odo_on(vid, day):
    readings = [f for f in fuel if f["vehicleId"] == vid and f["dateIso"] <= iso(day)]
    return readings[-1]["odometer"] if readings else None


def service(vid, sid, days_ago, types, cost, shop, extra_miles=40):
    day = today - timedelta(days=days_ago)
    services.append({"id": sid, "vehicleId": vid, "dateIso": iso(day), "serviceTypeIds": types, "odometer": odo_on(vid, day) + extra_miles, "cost": cost, "shop": shop})


service("demo-daily", "s1", 395, ["air_filter", "cabin_filter"], 64.0, "Main St Auto")
service("demo-daily", "s2", 160, ["engine_oil", "oil_filter"], 79.9, "Main St Auto")
service("demo-daily", "s3", 120, ["tire_rotation"], 25.0, "Tire Depot")
service("demo-daily", "s4", 75, ["brake_pads"], 289.0, "Main St Auto")
service("demo-wagon", "s5", 210, ["engine_oil", "oil_filter"], 92.5, "Quick Lube")
service("demo-wagon", "s6", 60, ["battery"], 189.0, "Quick Lube")

reminders += [
    {"id": "r1", "vehicleId": "demo-daily", "serviceTypeId": "engine_oil", "enabled": True, "notify": True, "everyDistance": 5000, "everyMonths": 6},
    {"id": "r2", "vehicleId": "demo-daily", "serviceTypeId": "tire_rotation", "enabled": True, "notify": True, "everyDistance": 7500},
    {"id": "r3", "vehicleId": "demo-daily", "serviceTypeId": "air_filter", "enabled": True, "notify": True, "everyMonths": 12},
    {"id": "r4", "vehicleId": "demo-daily", "serviceTypeId": "brake_fluid", "enabled": True, "notify": False, "everyMonths": 24},
    {"id": "r5", "vehicleId": "demo-wagon", "serviceTypeId": "engine_oil", "enabled": True, "notify": True, "everyDistance": 5000, "everyMonths": 6},
]


def expense(eid, vid, days_ago, category, amount, note=None):
    e = {"id": eid, "vehicleId": vid, "dateIso": iso(today - timedelta(days=days_ago)), "category": category, "amount": amount}
    if note:
        e["note"] = note
    expenses.append(e)


expense("e1", "demo-daily", 240, "insurance", 612.0)
expense("e2", "demo-daily", 150, "tax_registration", 185.0)
for i, days in enumerate((200, 130, 70, 21)):
    expense(f"e3{i}", "demo-daily", days, "wash", 14.0)
expense("e4", "demo-daily", 45, "parking", 36.0, "Downtown garage")
expense("e5", "demo-wagon", 230, "insurance", 488.0)

payload = {"schemaVersion": 1, "vehicles": vehicles, "fuel": fuel, "services": services, "expenses": expenses, "reminders": reminders,
           "settings": {"selectedVehicleId": "demo-daily", "lastManualBackupIso": iso(today - timedelta(days=12))}}
envelope = {"schemaVersion": 1, "appSlug": "odomark", "exportedAtIso": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"), "payload": payload}
Path(args.out).write_text(json.dumps(envelope, indent=2) + "\n", encoding="utf-8")
print(f"{args.out}: {len(fuel)} fill-ups, {len(services)} services, {len(expenses)} costs, {len(reminders)} reminders")
