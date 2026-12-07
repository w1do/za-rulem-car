import sqlalchemy as sa
from sqlalchemy.ext.asyncio import AsyncSession

NEARBY_LIMIT = 50

NEARBY_EXECUTORS_SQL = sa.text(
    """
    SELECT u.email AS email
    FROM executor_profiles p
    JOIN users u ON u.id = p.user_id
    WHERE p.verification_status = 'approved'
      AND u.is_active
      AND ST_DWithin(
          p.location,
          ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography,
          p.radius_km * 1000
      )
    ORDER BY p.location <-> ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography
    LIMIT :limit
    """
)


async def emails_within_radius(
    session: AsyncSession, lat: float, lon: float, limit: int = NEARBY_LIMIT
) -> list[str]:
    result = await session.execute(NEARBY_EXECUTORS_SQL, {"lat": lat, "lon": lon, "limit": limit})
    return [row.email for row in result]
