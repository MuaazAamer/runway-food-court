from datetime import datetime, timedelta

START_HOUR = 17

def business_day(moment=None):
    moment = moment or datetime.now()
    if moment.hour < START_HOUR:
        return moment.date() - timedelta(days=1)
    return moment.date()

def working_day(moment=None):
    return business_day(moment).isoformat()

def day_bounds(day):
    start = datetime(day.year, day.month, day.day, START_HOUR, 0, 0)
    end = start + timedelta(days=1) - timedelta(seconds=1)
    return start, end

def range_bounds(start_day, end_day):
    if start_day > end_day:
        start_day, end_day = end_day, start_day
    start, _ = day_bounds(start_day)
    _, end = day_bounds(end_day)
    return start_day, end_day, start, end

def period_dates(kind, moment=None):
    day = business_day(moment)
    if kind in ("day", "today"):
        return day, day
    if kind == "week":
        start = day - timedelta(days=day.weekday())
        return start, start + timedelta(days=6)
    if kind == "month":
        start = day.replace(day=1)
        next_month = (start.replace(day=28) + timedelta(days=4)).replace(day=1)
        return start, next_month - timedelta(days=1)
    if kind == "last_month":
        end = day.replace(day=1) - timedelta(days=1)
        return end.replace(day=1), end
    raise ValueError(kind)

def service_window(kind=None, start_day=None, end_day=None, moment=None):
    if kind is not None:
        start_day, end_day = period_dates(kind, moment)
    start_day, end_day, start, end = range_bounds(start_day, end_day)
    return {
        "from": start_day.isoformat(),
        "to": end_day.isoformat(),
        "start": start.isoformat(timespec="seconds"),
        "end": end.isoformat(timespec="seconds"),
    }
