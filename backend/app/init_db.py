import asyncio
from sqlalchemy import text
from app.db import Base, engine
import app.models  # noqa: F401


async def main():
    async with engine.begin() as conn:
        await conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        await conn.run_sync(Base.metadata.create_all)
    await engine.dispose()
    print("DB SCHEMA INITIALIZED OK")


if __name__ == "__main__":
    asyncio.run(main())
