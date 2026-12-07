def point_ewkt(lat: float, lon: float) -> str:
    return f"SRID=4326;POINT({lon:.6f} {lat:.6f})"


def round_coordinate(value: float) -> float:
    return round(value, 2)


def inside_area(
    lat: float, lon: float, *, min_lat: float, max_lat: float, min_lon: float, max_lon: float
) -> bool:
    return min_lat <= lat <= max_lat and min_lon <= lon <= max_lon
