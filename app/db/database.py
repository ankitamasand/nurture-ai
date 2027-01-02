"""The app's own database: Users, sessions, and (later) children and history.
SQLite file in data/. SQLAlchemy keeps the code the same if it moves to Postgres."""

import os
from pathlib import Path

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, sessionmaker

DB_PATH = Path(os.environ.get("ABBIT_DB", Path(__file__).resolve().parents[2] / "data" / "abbit.sqlite"))


# check_same_thread=False: FastAPI serves requests on several threads; each request gets its own session
engine = create_engine(f"sqlite:///{DB_PATH}", connect_args={"check_same_thread": False})


@event.listens_for(engine, "connect")
def _enable_foreign_keys(dbapi_connection, _record):
  # SQLite ignores foreign keys (and ON DELETE CASCADE) unless asked, on every connection
  dbapi_connection.execute("PRAGMA foreign_keys=ON")

SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)

class Base(DeclarativeBase):
  pass

def get_db():
  """FastAPI dependency: one database session per request, always closed."""
  db = SessionLocal()
  try:
    yield db
  finally:
    db.close()

def init_db():
  from app.db import models # noqa: F401 (importing registers the tables on Base)

  DB_PATH.parent.mkdir(exist_ok=True)
  Base.metadata.create_all(engine) # creates missing tables; never changes existing ones


